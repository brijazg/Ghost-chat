import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Copy, Flame, Trash2 } from "lucide-react";
import { useGhost } from "@/lib/ghost/session";
import { copyText } from "@/lib/ghost/share";
import type { Payload } from "@/lib/ghost/crypto";
import type { StoredMessage } from "@/lib/ghost/vault";
import { revealMessage } from "@/lib/ghost/vault";
import { Button, ErrorNote, formatWhen } from "./ui";

type Revealed = { payload: Payload; cipher: string };

export function ThreadView({ threadId, onBack }: { threadId: string; onBack: () => void }) {
  const ghost = useGhost();
  const thread = ghost.vault?.threads.find((item) => item.id === threadId);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, Revealed>>({});
  const [capsule, setCapsule] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmShred, setConfirmShred] = useState(false);
  const peerConnected = ghost.isPeerConnected(threadId);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [thread?.messages.length, capsule]);

  useEffect(() => {
    const message = [...(thread?.messages ?? [])].reverse().find((item) => item.dir === "in");
    if (!message || !ghost.vault || revealed[message.id]) return;
    void unseal(message);
    // Incoming messages are opened automatically when the thread grows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread?.messages.length]);

  if (!thread || !ghost.vault) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6">
        <p className="text-sm text-muted">This ghost is gone.</p>
        <Button variant="quiet" onClick={onBack}>
          Back
        </Button>
      </div>
    );
  }

  async function unseal(message: StoredMessage) {
    if (!ghost.vault || revealed[message.id]) return;
    const payload = await revealMessage(ghost.vault, message);
    setRevealed((current) => ({
      ...current,
      [message.id]: { payload, cipher: message.seal.ct },
    }));
    if (typeof payload.burnSec === "number") {
      ghost.armBurn(threadId, message.id, payload.burnSec * 1000);
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    const result = await ghost.send(threadId, text);
    setBusy(false);
    if (!result) return;
    setBody("");
    setCapsule(result.capsule);
    setCopied(false);
    setRevealed((current) => ({
      ...current,
      [result.messageId]: { payload: result.payload, cipher: result.cipher },
    }));
    if (typeof result.payload.burnSec === "number") {
      ghost.armBurn(threadId, result.messageId, result.payload.burnSec * 1000);
    }
  }

  async function shred() {
    await ghost.shredThread(threadId);
    onBack();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-1 px-2 pt-2">
        <button type="button" className="grid size-11 place-items-center" onClick={onBack} aria-label="Back">
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold">{thread.title}</h1>
          <p className="truncate text-xs text-muted">
            {thread.peerCard
              ? peerConnected
                ? "Connected · End-to-end encrypted"
                : "Waiting for contact · both devices must be online"
              : thread.burnSec
                ? `Burns ${thread.burnSec}s after unseal`
                : "Kept until you shred it"}
          </p>
        </div>
        <button
          type="button"
          className="grid size-11 place-items-center text-danger"
          aria-label="Shred ghost"
          onClick={() => setConfirmShred((value) => !value)}
        >
          <Trash2 className="size-5" />
        </button>
      </header>
      {confirmShred ? (
        <div className="mx-5 mb-2 flex items-center justify-between gap-3 rounded-xl border border-danger bg-surface px-3 py-2">
          <p className="text-sm text-danger">Shred this ghost and every seal in it?</p>
          <Button variant="danger" className="h-10 shrink-0" onClick={() => void shred()}>
            Shred
          </Button>
        </div>
      ) : null}
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
        {thread.messages.length === 0 ? (
          <p className="m-auto max-w-xs text-center text-sm leading-6 text-muted">
            Messages are encrypted on this device. Incoming live messages open automatically; older seals can be tapped.
          </p>
        ) : (
          thread.messages.map((message) => (
            <MessageCard
              key={message.id}
              message={message}
              revealed={revealed[message.id]}
              onUnseal={() => void unseal(message)}
            />
          ))
        )}
        {capsule && ghost.error ? (
          <div className="msg-in rounded-2xl border border-border bg-elevated p-3">
            <p className="text-sm font-medium">Encrypted delivery fallback</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Automatic delivery did not complete. You can share this encrypted backup instead.
            </p>
            <p className="mt-2 max-h-24 overflow-y-auto font-mono text-xs break-all text-muted">{capsule}</p>
            <Button
              variant="quiet"
              className="mt-3 h-10"
              onClick={() => {
                void copyText(capsule).then((ok) => setCopied(ok));
              }}
            >
              <Copy className="size-4" />
              {copied ? "Copied" : "Copy drop"}
            </Button>
          </div>
        ) : null}
        <ErrorNote text={ghost.error} />
      </div>
      <form onSubmit={onSubmit} className="safe-b flex items-end gap-2 border-t border-border px-3 pt-3">
        <textarea
          value={body}
          maxLength={4000}
          rows={1}
          placeholder={thread.peerCard ? "Write a message…" : "Write a private note…"}
          aria-label="Message"
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-border bg-surface px-3 py-3 text-base text-fg outline-none placeholder:text-muted"
        />
        <Button
          type="submit"
          disabled={busy || body.trim().length === 0 || (!!thread.peerCard && !peerConnected)}
          className="h-12 shrink-0 px-4"
        >
          {thread.peerCard ? "Send" : "Seal"}
        </Button>
      </form>
    </div>
  );
}

function MessageCard({
  message,
  revealed,
  onUnseal,
}: {
  message: StoredMessage;
  revealed?: Revealed;
  onUnseal: () => void;
}) {
  const [showCipher, setShowCipher] = useState(false);
  const mine = message.dir === "out";
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!revealed || typeof revealed.payload.burnSec !== "number") return;
    const until = Date.now() + revealed.payload.burnSec * 1000;
    const tick = () => setLeft(Math.max(0, until - Date.now()));
    tick();
    const handle = window.setInterval(tick, 200);
    return () => window.clearInterval(handle);
  }, [revealed]);

  if (!revealed) {
    return (
      <button
        type="button"
        onClick={onUnseal}
        className={`msg-in max-w-[90%] rounded-2xl border border-border bg-surface px-3 py-3 text-left ${mine ? "self-end" : "self-start"}`}
      >
        <span className="block text-sm font-medium">Sealed</span>
        <span className="mt-1 block font-mono text-xs break-all text-muted">
          {message.seal.ct.slice(0, 36)}…
        </span>
        <span className="mt-2 block text-xs text-accent">Tap to unseal</span>
      </button>
    );
  }

  return (
    <article
      className={`msg-in max-w-[90%] rounded-2xl px-3 py-3 ${mine ? "self-end bg-accent text-accent-ink" : "self-start border border-border bg-surface text-fg"}`}
    >
      <p className="text-sm leading-6 whitespace-pre-wrap">{revealed.payload.body}</p>
      <p className={`mt-2 flex items-center gap-2 text-xs ${mine ? "text-accent-ink/80" : "text-muted"}`}>
        <span className="tabular-nums">{formatWhen(revealed.payload.sentAt)}</span>
        {left !== null ? (
          <span className="inline-flex items-center gap-1">
            <Flame className="size-3" />
            {Math.ceil(left / 1000)}s
          </span>
        ) : null}
      </p>
      {showCipher ? (
        <p className={`mt-2 font-mono text-xs break-all ${mine ? "text-accent-ink/80" : "text-muted"}`}>
          {revealed.cipher}
        </p>
      ) : null}
      <button
        type="button"
        className={`mt-2 text-xs font-medium underline-offset-2 ${mine ? "text-accent-ink" : "text-accent"}`}
        onClick={() => setShowCipher((value) => !value)}
      >
        {showCipher ? "Hide ciphertext" : "Show ciphertext"}
      </button>
    </article>
  );
}
