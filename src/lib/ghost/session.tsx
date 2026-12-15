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
import { randomId } from "./bytes";
import {
  acceptDrop,
  clearPersisted,
  createThread,
  createVault,
  loadPersisted,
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
};

const GhostContext = createContext<GhostApi | null>(null);

const burnTimers = new Map<string, number>();

function clearBurns() {
  for (const handle of burnTimers.values()) window.clearTimeout(handle);
  burnTimers.clear();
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

  const unlock = useCallback(
    async (passphrase: string) => {
      setBusy(true);
      setError(null);
      try {
        const next = await unlockVault(passphrase);
        replaceVault(next);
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

  const shred = useCallback(() => {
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
    async (threadId: string, body: string, allowOffline = false) => {
      setError(null);
      try {
        return await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return null;
          const thread = current.threads.find((item) => item.id === threadId);
          if (!thread) return null;
          const room = rooms.current.get(threadId);
          const peer = room?.peerList().find((item) => item.connectionState === "connected");
          if (thread.peerFp && !peer && !allowOffline) {
            setError("Your contact is offline. Ask them to open Ghost Chat, then try again.");
            return null;
          }
          const result = await sendMessage(current, threadId, body);
          replaceVault(result.vault);
          if (result.capsule && room && peer) {
            const delivered = room.send({ type: "ghost-capsule", capsule: result.capsule }, peer.id);
            if (delivered === 0) {
              setError("Connection dropped before delivery. Your encrypted message is saved here; reconnect and send it again.");
            }
          }
          return { capsule: result.capsule, messageId: result.message.id, payload: result.payload, cipher: result.message.seal.ct };
        });
      } catch (err) {
        setError(messageOf(err));
        return null;
      }
    },
    [replaceVault, runExclusive],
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
    async (capsule: string) => {
      try {
        await runExclusive(async () => {
          const current = vaultRef.current;
          if (!current) return;
          const result = await acceptDrop(current, capsule, true);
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
            const packet = data as { type?: unknown; capsule?: unknown };
            if (packet.type === "ghost-capsule" && typeof packet.capsule === "string") {
              void receiveCapsule(packet.capsule);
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
      shred,
      createThread: makeThread,
      send,
      openDrop,
      shredThread,
      shredMessage,
      armBurn,
      isPeerConnected,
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
      shred,
      makeThread,
      send,
      openDrop,
      shredThread,
      shredMessage,
      armBurn,
      isPeerConnected,
    ],
  );

  return <GhostContext.Provider value={api}>{children}</GhostContext.Provider>;
}

export function useGhost(): GhostApi {
  const ctx = useContext(GhostContext);
  if (!ctx) throw new Error("Ghost Chat is not ready.");
  return ctx;
}
