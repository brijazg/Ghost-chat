import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { useGhost } from "@/lib/ghost/session";
import { copyText, shareText } from "@/lib/ghost/share";
import { fingerprintOf, SealError, type Payload } from "@/lib/ghost/crypto";
import { Area, BurnPicker, Button, ErrorNote, FingerprintText } from "./ui";

export function Drop({ onOpenThread }: { onOpenThread: (id: string) => void }) {
  const ghost = useGhost();
  const card = ghost.vault?.card ?? "";
  const [mode, setMode] = useState<"id" | "seal" | "open">("id");
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="px-5 pt-4 pb-3">
        <p className="text-xs tracking-widest text-accent uppercase">Hand-off</p>
        <h1 className="text-2xl font-semibold">Drop</h1>
      </header>
      <div className="flex gap-2 px-5 pb-3">
        {(
          [
            ["id", "Your id"],
            ["seal", "Seal"],
            ["open", "Open"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`h-10 flex-1 rounded-xl text-sm font-medium ${mode === id ? "bg-accent text-accent-ink" : "bg-elevated text-muted"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        {mode === "id" ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm leading-6 text-muted">
              Compare this code with the other person on a channel you already trust. Then share
              the ghost id. It is a public key, not a secret.
            </p>
            {ghost.fingerprint ? <FingerprintText hex={ghost.fingerprint} /> : null}
            <p className="max-h-40 overflow-y-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs break-all text-muted">
              {card}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="quiet"
                onClick={() => {
                  void copyText(card).then((ok) => setCopied(ok));
                }}
              >
                <Copy className="size-4" />
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button variant="quiet" onClick={() => void shareText("Ghost Chat id", card)}>
                <Share2 className="size-4" />
                Share
              </Button>
            </div>
          </div>
        ) : null}
        {mode === "seal" ? <SealForm /> : null}
        {mode === "open" ? <OpenForm onOpenThread={onOpenThread} /> : null}
      </div>
    </div>
  );
}

function SealForm() {
  const ghost = useGhost();
  const [peer, setPeer] = useState("");
  const [body, setBody] = useState("");
  const [burn, setBurn] = useState<number | null>(null);
  const [capsule, setCapsule] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function seal() {
    setLocalError(null);
    if (!peer.trim()) {
      setLocalError("Enter the other person's Ghost ID first.");
      return;
    }
    if (!body.trim()) {
      setLocalError("Write the message first.");
      return;
    }

    try {
      const recipientFingerprint = await fingerprintOf(peer);
      if (recipientFingerprint === ghost.fingerprint) {
        setLocalError("That Ghost ID belongs to this device. Use another person's Ghost ID.");
        return;
      }
    } catch (error) {
      setLocalError(error instanceof SealError ? error.message : "That Ghost ID is invalid.");
      return;
    }

    const id = await ghost.createThread({
      title: body.trim().slice(0, 32),
      burnSec: burn,
      peerCard: peer.trim(),
    });
    if (!id) {
      setLocalError(ghost.error ?? "Could not create the drop.");
      return;
    }
    const result = await ghost.send(id, body.trim(), true);
    if (!result?.capsule) {
      setLocalError(ghost.error ?? "Could not seal this drop for the recipient.");
      return;
    }
    setCapsule(result.capsule);
    setBody("");
    setCopied(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <Area
        label="Their ghost id"
        name="drop-peer"
        value={peer}
        spellCheck={false}
        className="min-h-24 font-mono text-xs"
        onChange={(event) => {
          setPeer(event.target.value);
          setCapsule(null);
          setLocalError(null);
        }}
        placeholder="ghost1.…"
      />
      <Area
        label="Message"
        name="drop-body"
        value={body}
        maxLength={4000}
        onChange={(event) => {
          setBody(event.target.value);
          setCapsule(null);
          setLocalError(null);
        }}
      />
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted">After they open it</p>
        <BurnPicker value={burn} onChange={setBurn} />
      </div>
      <ErrorNote text={localError ?? ghost.error} />
      <Button onClick={() => void seal()} disabled={ghost.busy}>
        Seal drop
      </Button>
      {capsule ? (
        <div className="rounded-2xl border border-border bg-surface p-3">
          <p className="text-sm font-medium">Only their key opens this</p>
          <p className="mt-2 max-h-36 overflow-y-auto font-mono text-xs break-all text-muted">{capsule}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              variant="quiet"
              onClick={() => {
                void copyText(capsule).then((ok) => setCopied(ok));
              }}
            >
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button variant="quiet" onClick={() => void shareText("Ghost Chat drop", capsule)}>
              Share
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function OpenForm({ onOpenThread }: { onOpenThread: (id: string) => void }) {
  const ghost = useGhost();
  const [text, setText] = useState("");
  const [opened, setOpened] = useState<Payload | null>(null);
  const [kept, setKept] = useState(false);
  const [threadId, setThreadId] = useState("");

  async function open() {
    const result = await ghost.openDrop(text);
    if (!result) return;
    setOpened(result.payload);
    setKept(result.kept);
    setThreadId(result.threadId);
    setText("");
    if (typeof result.payload.burnSec === "number") {
      window.setTimeout(() => setOpened(null), result.payload.burnSec * 1000);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Area
        label="Paste a drop"
        name="capsule"
        value={text}
        spellCheck={false}
        className="min-h-36 font-mono text-xs"
        onChange={(event) => setText(event.target.value)}
        placeholder="ghost1.drop.…"
      />
      <ErrorNote text={ghost.error} />
      <Button onClick={() => void open()} disabled={text.trim().length === 0}>
        Open
      </Button>
      {opened ? (
        <article className="rounded-2xl border border-border bg-surface p-3">
          <p className="text-xs text-muted">
            From {opened.fromName}
            {typeof opened.burnSec === "number" ? ` · burns in ${opened.burnSec}s` : ""}
          </p>
          <p className="mt-2 text-sm leading-6 whitespace-pre-wrap">{opened.body}</p>
          {kept && threadId ? (
            <Button variant="quiet" className="mt-3" onClick={() => onOpenThread(threadId)}>
              Filed in chats
            </Button>
          ) : (
            <p className="mt-3 text-xs text-muted">Not written to the vault. It will leave the screen.</p>
          )}
        </article>
      ) : null}
    </div>
  );
}
