import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { fingerprintOf, privateRoomId, SealError, type Payload } from "./crypto";
import { P2PRoom } from "@/lib/multiplayer";
import { bytesToB64, randomId } from "./bytes";
import {
  acceptDrop,
  clearPersisted,
  clearConversationData,
  importVaultBackup,
  createThread,
  createVault,
  loadPersisted,
  markMessageQueued,
  removeMessage,
  removeThread,
  savePersisted,
  sendMessage,
  unlockVault,
  type Unlocked,
} from "./vault";

type Status = "boot" | "create" | "locked" | "open" | "broken";

type SendResult = { capsule: string | null; messageId: string; payload: Payload; cipher: string };
type DropResult = { payload: Payload; kept: boolean; threadId: string };

type GhostApi = {
  status: Status;
  busy: boolean;
  error: string | null;
  notice: string | null;
  fingerprint: string | null;
  vault: Unlocked | null;
  clearError: () => void;
  create: (codename: string, passphrase: string) => Promise<boolean>;
  unlock: (passphrase: string) => Promise<boolean>;
  lock: () => void;
  endTrial: () => void;
  shred: () => void;
  createThread: (input: {
    title: string;
    burnSec: number | null;
    peerCard: string | null;
  }) => Promise<string | null>;
  send: (threadId: string, body: string, allowOffline?: boolean) => Promise<SendResult | null>;
  openDrop: (text: string) => Promise<DropResult | null>;
  shredThread: (threadId: string) => Promise<void>;
  shredMessage: (threadId: string, messageId: string) => void;
  armBurn: (threadId: string, messageId: string, ms: number) => void;
  isPeerConnected: (threadId: string) => boolean;
  importBackup: (raw: string) => Promise<boolean>;
};

const GhostContext = createContext<GhostApi | null>(null);

const burnTimers = new Map<string, number>();

function clearBurns() {
  for (const handle of burnTimers.values()) window.clearTimeout(handle);
  burnTimers.clear();
}


type GhostAndroidBridge = { getFcmToken?: () => string };
declare global {
  interface Window { GhostAndroid?: GhostAndroidBridge }
}

function offlineEndpoint(): string {
  const configured = (import.meta.env.VITE_GHOSTCHAT_SIGNALING_URL as string | undefined)?.trim();
  return configured ? new URL("/api/rtc", configured).toString() : "/api/rtc";
}

async function signedOfflineRequest(
  vault: Unlocked,
  purpose: "register" | "sync" | "ack" | "unregister",
  op: "offline-register" | "offline-sync" | "offline-ack" | "offline-unregister",
  extra: Record<string, unknown> = {},
): Promise<Record<string, unknown>> {
  const endpoint = offlineEndpoint();
  const challengeResponse = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op: "offline-challenge", card: vault.card, purpose }),
  });
  const challengeBody = await challengeResponse.json() as { challenge?: string; error?: string };
  if (!challengeResponse.ok || !challengeBody.challenge) {
    throw new Error(challengeBody.error || "Could not prepare secure offline delivery.");
  }
  const signed = new TextEncoder().encode(`${purpose}:${challengeBody.challenge}:${vault.fingerprint}`);
  const rawSignature = new Uint8Array(await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    vault.ecdsaPrivate,
    signed,
  ));
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      op,
      card: vault.card,
      challenge: challengeBody.challenge,
      signature: bytesToB64(rawSignature),
      ...extra,
    }),
  });
  const data = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Offline delivery request failed.");
  return data;
}

async function registerOfflineDevice(vault: Unlocked, token: string | null): Promise<void> {
  const allowedSenders = [...new Set(vault.threads.map((thread) => thread.peerFp).filter((fp): fp is string => !!fp))];
  await signedOfflineRequest(vault, "register", "offline-register", {
    fcmToken: token,
    allowedSenders,
  });
}

async function beginTrial(fingerprint: string): Promise<void> {
  try {
    const response = await fetch("/api/billing/trial", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ op: "start", fingerprint }),
    });
    if (!response.ok) {
      const result = await response.json() as { error?: string };
      console.warn("[GhostChat] Trial could not be started:", result.error || response.status);
    }
  } catch (error) {
    console.warn("[GhostChat] Trial service unavailable:", error);
  }
}

function messageOf(error: unknown): string {
  if (error instanceof SealError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something in the seal failed.";
}

export function GhostProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("create");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [vault, setVault] = useState<Unlocked | null>(null);
  const vaultRef = useRef<Unlocked | null>(null);
  const queue = useRef(Promise.resolve());
  const rooms = useRef(new Map<string, P2PRoom>());
  const [connectedThreads, setConnectedThreads] = useState<string[]>([]);

  const replaceVault = useCallback((next: Unlocked | null) => {
    vaultRef.current = next;
    setVault(next);
    setFingerprint(next?.fingerprint ?? null);
  }, []);

  const runExclusive = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task, task);
    queue.current = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }, []);

  useEffect(() => {
    try {
      const record = loadPersisted();
      if (!record) {
        setStatus("create");
        return;
      }
      void fingerprintOf(record.card)
        .then((fp) => setFingerprint(fp))
        .catch(() => setFingerprint(null));
      setStatus("locked");
    } catch {
      setStatus("broken");
    }
  }, []);

  const create = useCallback(
    async (codename: string, passphrase: string) => {
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const next = await createVault(codename.trim(), passphrase);
        replaceVault(next);
        void beginTrial(next.fingerprint);
        setStatus("open");
        return true;
      } catch (err) {
        setError(messageOf(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [replaceVault],
  );

  const importBackup = useCallback(
    async (raw: string) => {
      setBusy(true);
      setError(null);
      try {
        const record = importVaultBackup(raw);
        const fp = await fingerprintOf(record.card);
        setFingerprint(fp);
        setNotice("Encrypted backup imported. Unlock it with the original passphrase.");
        setStatus("locked");
        return true;
      } catch (err) {
        setError(messageOf(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const unlock = useCallback(
    async (passphrase: string) => {
      setBusy(true);
      setError(null);
      try {
        const next = await unlockVault(passphrase);
        replaceVault(next);
        void beginTrial(next.fingerprint);
        setStatus("open");
        return true;
      } catch (err) {
        setError(messageOf(err));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [replaceVault],
  );

  const lock = useCallback(() => {
    clearBurns();
    vaultRef.current = null;
    setVault(null);
    setError(null);
    setStatus("locked");
    const record = loadPersisted();
    if (record) {
      void fingerprintOf(record.card)
        .then((fp) => setFingerprint(fp))
        .catch(() => setFingerprint(null));
    }
  }, []);

  const endTrial = useCallback(() => {
    clearBurns();
    const current = vaultRef.current;
    if (current) {
      clearConversationData(current);
      setFingerprint(current.fingerprint);
    }
    vaultRef.current = null;
    setVault(null);
    setError(null);
    setNotice("Trial ended. Conversations and messages were cleared; your Ghost ID and keys were kept.");
    setStatus("locked");
  }, []);

  const shred = useCallback(() => {
    const current = vaultRef.current;
    if (current) void signedOfflineRequest(current, "unregister", "offline-unregister").catch(() => {});
    clearBurns();
    clearPersisted();
    vaultRef.current = null;
    setVault(null);
    setFingerprint(null);
    setError(null);
    setNotice("Vault shredded. Nothing on this device can open it.");
    setStatus("create");
  }, []);

  const shredMessage = useCallback(
    (threadId: string, messageId: string) => {
      void runExclusive(async () => {
        const current = vaultRef.current;
        if (!current) {
          const record = loadPersisted();
          if (!record) return;
          savePersisted({
            ...record,
            threads: record.threads.map((thread) =>
              thread.id === threadId
                ? {
                    ...thread,
                    messages: thread.messages.filter((message) => message.id !== messageId),
                  }
                : thread,
            ),
          });
          return;
        }
        replaceVault(removeMessage(current, threadId, messageId));
      });
    },
    [replaceVault, runExclusive],
  );

  const armBurn = useCallback(
    (threadId: string, messageId: string, ms: number) => {
      if (burnTimers.has(messageId)) return;
      const handle = window.setTimeout(() => {
        burnTimers.delete(messageId);
        shredMessage(threadId, messageId);
      }, ms);
      burnTimers.set(messageId, handle);
    },
    [shredMessage],
  );

  const makeThread = useCallback(
    async (input: { title: string; burnSec: number | null; peerCard: string | null }) => {
      setError(null);
      try {
        return await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return null;
          const result = await createThread(current, input);
          replaceVault(result.vault);
          return result.id;
        });
      } catch (err) {
        setError(messageOf(err));
        return null;
      }
    },
    [replaceVault, runExclusive],
  );

  const send = useCallback(
    async (threadId: string, body: string, _allowOffline = false) => {
      setError(null);
      try {
        return await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return null;
          const thread = current.threads.find((item) => item.id === threadId);
          if (!thread) return null;
          const trialResponse = await fetch("/api/billing/trial", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ op: "check", fingerprint: current.fingerprint, chatId: thread.peerFp || threadId }),
          });
          const trialResult = await trialResponse.json() as { allowed?: boolean; premium?: boolean; error?: string; trialExpired?: boolean; chatExpired?: boolean };
          if (!trialResponse.ok || !trialResult.allowed) {
            const message = trialResult.error || "Could not verify the trial. Connect to the internet and try again.";
            if (trialResult.trialExpired) {
              clearConversationData(current);
              endTrial();
            } else if (trialResult.chatExpired) {
              replaceVault(removeThread(current, threadId));
            }
            setError(message);
            return null;
          }
          const room = rooms.current.get(threadId);
          const peer = room?.peerList().find((item) => item.connectionState === "connected");
          const result = await sendMessage(current, threadId, body);
          replaceVault(result.vault);
          if (result.capsule && thread.peerFp) {
            if (room && peer) {
              // A live P2P delivery is sufficient. Do not enqueue a duplicate
              // offline copy, which can fail when the recipient has not
              // registered an offline mailbox yet and show a false fallback.
              room.send({ type: "ghost-capsule", capsule: result.capsule, messageId: result.message.id }, peer.id);
            } else {
              // No live peer: store the signed encrypted capsule for later sync.
              try {
                await fetch(offlineEndpoint(), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  op: "offline-enqueue",
                  recipientFp: thread.peerFp,
                  messageId: result.message.id,
                  capsule: result.capsule,
                }),
              }).then(async (response) => {
                const data = await response.json() as { error?: string; pushSent?: boolean; delivered?: boolean };
                if (!response.ok) throw new Error(data.error || "Offline delivery was not accepted.");
                const latest = vaultRef.current;
                if (latest) replaceVault(markMessageQueued(latest, threadId, result.message.id, data.pushSent === true || data.delivered === true));
                if (!data.pushSent && !data.delivered) setNotice("Encrypted message queued. Push notification could not be confirmed; delivery will sync when the recipient opens Ghost Chat.");
                });
              } catch (queueError) {
                setError(queueError instanceof Error ? queueError.message : "Message is saved on this device, but offline delivery could not be confirmed.");
              }
            }
          }
          return { capsule: result.capsule, messageId: result.message.id, payload: result.payload, cipher: result.message.seal.ct };
        });
      } catch (err) {
        setError(messageOf(err));
        return null;
      }
    },
    [replaceVault, runExclusive, endTrial],
  );

  const openDrop = useCallback(
    async (text: string) => {
      setError(null);
      try {
        return await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return null;
          const result = await acceptDrop(current, text);
          replaceVault(result.vault);
          return { payload: result.payload, kept: result.kept, threadId: result.threadId };
        });
      } catch (err) {
        setError(messageOf(err));
        return null;
      }
    },
    [replaceVault, runExclusive],
  );

  const receiveCapsule = useCallback(
    async (capsule: string, remoteId?: string) => {
      try {
        await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return;
          const result = await acceptDrop(current, capsule, true, remoteId);
          replaceVault(result.vault);
          setNotice(`New message from ${result.payload.fromName}.`);
        });
      } catch (err) {
        setError(messageOf(err));
      }
    },
    [replaceVault, runExclusive],
  );


  const peerThreadsKey = vault?.threads
    .filter((thread) => thread.peerCard && thread.peerFp)
    .map((thread) => `${thread.id}:${thread.peerFp}`)
    .sort()
    .join("|") ?? "";

  useEffect(() => {
    if (status !== "open" || !vault) return;
    let active = true;
    let syncing = false;
    let retryingOutgoing = false;

    const register = async (token: string | null) => {
      const current = vaultRef.current;
      if (!current || !active) return;
      try {
        await registerOfflineDevice(current, token);
      } catch (err) {
        setError(`Offline notification setup: ${messageOf(err)}`);
      }
    };

    const retryOutgoing = async () => {
      if (retryingOutgoing || !navigator.onLine || !active) return;
      retryingOutgoing = true;
      try {
        const current = vaultRef.current;
        if (!current) return;
        for (const thread of current.threads) {
          if (!thread.peerFp) continue;
          for (const message of thread.messages) {
            if (message.dir !== "out" || !message.capsule || (message.remoteQueued !== false && message.remotePushSent !== false)) continue;
            try {
              const response = await fetch(offlineEndpoint(), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  op: "offline-enqueue",
                  recipientFp: thread.peerFp,
                  messageId: message.id,
                  capsule: message.capsule,
                }),
              });
              if (!response.ok) continue;
              const result = await response.json() as { pushSent?: boolean; delivered?: boolean };
              await runExclusive(async () => {
                const latest = vaultRef.current;
                if (latest) replaceVault(markMessageQueued(latest, thread.id, message.id, result.pushSent === true || result.delivered === true));
              });
            } catch {
              // Keep the locally sealed message pending; retry on the next online/foreground pass.
            }
          }
        }
      } finally {
        retryingOutgoing = false;
      }
    };

    const sync = async () => {
      if (syncing || !navigator.onLine) return;
      const current = vaultRef.current;
      if (!current || !active) return;
      syncing = true;
      try {
        const response = await signedOfflineRequest(current, "sync", "offline-sync");
        const messages = Array.isArray(response.messages) ? response.messages as Array<{ id: string; capsule: string }> : [];
        const acknowledged: string[] = [];
        for (const item of messages) {
          if (!active || typeof item.id !== "string" || typeof item.capsule !== "string") continue;
          try {
            await runExclusive(async () => {
              const latest = vaultRef.current;
              if (!latest) return;
              const received = await acceptDrop(latest, item.capsule, true, item.id);
              if (received.kept || received.threadId) {
                replaceVault(received.vault);
                acknowledged.push(item.id);
                if (received.kept) setNotice(`New encrypted message from ${received.payload.fromName}.`);
              }
            });
          } catch (err) {
            setError(`Could not open an offline message: ${messageOf(err)}`);
          }
        }
        if (acknowledged.length) {
          await signedOfflineRequest(current, "ack", "offline-ack", { ids: acknowledged });
        }
      } catch (err) {
        const message = messageOf(err);
        if (!message.toLowerCase().includes("recipient has not")) {
          setError(`Offline sync: ${message}`);
        }
      } finally {
        syncing = false;
      }
    };

    const token = window.GhostAndroid?.getFcmToken?.() || null;
    void register(token);
    void sync();
    void retryOutgoing();
    const onToken = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string" && detail.length > 0) void register(detail);
    };
    const onOnline = () => { void sync(); void retryOutgoing(); };
    const onVisible = () => {
      if (document.visibilityState === "visible") { void sync(); void retryOutgoing(); }
    };
    window.addEventListener("ghostchat:fcm-token", onToken);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => void sync(), 20_000);
    const retryTimer = window.setInterval(() => void retryOutgoing(), 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.clearInterval(retryTimer);
      window.removeEventListener("ghostchat:fcm-token", onToken);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [status, vault?.fingerprint, peerThreadsKey, replaceVault, runExclusive]);
  useEffect(() => {
    if (status !== "open" || !vaultRef.current) return;
    const current = vaultRef.current;
    const activeRooms = new Map<string, P2PRoom>();
    const uniqueRooms = new Map<string, P2PRoom>();
    const threadIdsByPeer = new Map<string, { threadIds: string[]; card: string }>();
    let cancelled = false;
    rooms.current = activeRooms;
    for (const thread of current.threads) {
      if (!thread.peerCard || !thread.peerFp) continue;
      const group = threadIdsByPeer.get(thread.peerFp) ?? { threadIds: [], card: thread.peerCard };
      group.threadIds.push(thread.id);
      threadIdsByPeer.set(thread.peerFp, group);
    }
    void (async () => {
      for (const [peerFp, group] of threadIdsByPeer) {
        const roomId = await privateRoomId(group.card, current.ecdhPrivate);
        if (cancelled) return;
        const p2p = new P2PRoom({
          room: roomId,
          selfId: `p-${randomId()}`,
          name: current.codename,
          onConnected: () => {
            setError((existing) => existing?.startsWith("Live connection server:") ? null : existing);
          },
          onSignalingError: (message) => {
            setError(`Live connection server: ${message}`);
          },
          onPeersChanged: (peers) => {
            setConnectedThreads((existing) => {
              const connected = peers.some((peer) => peer.connectionState === "connected");
              const next = new Set(existing);
              for (const threadId of group.threadIds) {
                if (connected) next.add(threadId);
                else next.delete(threadId);
              }
              return [...next];
            });
          },
          onMessage: (_from, data, channel) => {
            if (channel !== "reliable" || !data || typeof data !== "object") return;
            const packet = data as { type?: unknown; capsule?: unknown; messageId?: unknown };
            if (packet.type === "ghost-capsule" && typeof packet.capsule === "string") {
              void receiveCapsule(packet.capsule, typeof packet.messageId === "string" ? packet.messageId : undefined);
            }
          },
        });
        uniqueRooms.set(peerFp, p2p);
        for (const threadId of group.threadIds) activeRooms.set(threadId, p2p);
        void p2p.join();
      }
    })().catch((err) => setError(messageOf(err)));
    return () => {
      cancelled = true;
      for (const room of uniqueRooms.values()) room.close();
      if (rooms.current === activeRooms) rooms.current = new Map();
      setConnectedThreads((existing) => existing.filter((id) => !activeRooms.has(id)));
    };
  }, [status, vault?.fingerprint, vault?.codename, peerThreadsKey, receiveCapsule]);

  const isPeerConnected = useCallback(
    (threadId: string) => connectedThreads.includes(threadId),
    [connectedThreads],
  );

  const shredThread = useCallback(
    async (threadId: string) => {
      await runExclusive(async () => {
        const current = vaultRef.current;
        if (!current) return;
        replaceVault(removeThread(current, threadId));
      });
    },
    [replaceVault, runExclusive],
  );

  const api = useMemo<GhostApi>(
    () => ({
      status,
      busy,
      error,
      notice,
      fingerprint,
      vault,
      clearError: () => setError(null),
      create,
      unlock,
      lock,
      endTrial,
      shred,
      createThread: makeThread,
      send,
      openDrop,
      shredThread,
      shredMessage,
      armBurn,
      isPeerConnected,
      importBackup,
    }),
    [
      status,
      busy,
      error,
      notice,
      fingerprint,
      vault,
      create,
      unlock,
      lock,
      endTrial,
      shred,
      makeThread,
      send,
      openDrop,
      shredThread,
      shredMessage,
      armBurn,
      isPeerConnected,
      importBackup,
    ],
  );

  return <GhostContext.Provider value={api}>{children}</GhostContext.Provider>;
}

export function useGhost(): GhostApi {
  const ctx = useContext(GhostContext);
  if (!ctx) throw new Error("Ghost Chat is not ready.");
  return ctx;
}
