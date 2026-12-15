import { useState, type FormEvent } from "react";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { useGhost } from "@/lib/ghost/session";
import { formatFingerprint } from "@/lib/ghost/crypto";
import { Area, BurnPicker, Button, ErrorNote, Field } from "./ui";

export function Chats({ onOpen, onCreate }: { onOpen: (id: string) => void; onCreate: () => void }) {
  const ghost = useGhost();
  const threads = ghost.vault?.threads ?? [];
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const shown = needle ? threads.filter((thread) => thread.title.toLowerCase().includes(needle)) : threads;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between px-5 pt-4 pb-2">
        <div>
          <p className="text-xs tracking-widest text-accent uppercase">Ghost Chat</p>
          <h1 className="text-2xl font-semibold">Chats</h1>
        </div>
        <p className="text-sm text-muted">{ghost.vault?.codename}</p>
      </header>
      <div className="px-5 pb-3">
        <Button className="w-full" onClick={onCreate}>
          New ghost
        </Button>
      </div>
      {threads.length > 2 ? (
        <div className="px-5 pb-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter"
            aria-label="Filter chats"
            className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-base text-fg outline-none placeholder:text-muted"
          />
        </div>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {threads.length === 0 ? (
          <div className="flex h-full flex-col items-start justify-center gap-2">
            <LockKeyhole className="size-6 text-accent" />
            <h2 className="text-lg font-semibold">No ghosts yet</h2>
            <p className="max-w-xs text-sm leading-6 text-muted">
              A note stays on this device. For a live chat, both people must add each other’s ghost
              id, then both people must keep Ghost Chat open at the same time. Messages are end-to-end encrypted.
            </p>
          </div>
        ) : shown.length === 0 ? (
          <p className="pt-8 text-sm text-muted">Nothing matches that filter.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {shown.map((thread) => (
              <li key={thread.id}>
                <button
                  type="button"
                  onClick={() => onOpen(thread.id)}
                  className="flex w-full flex-col gap-1 rounded-2xl border border-border bg-surface px-3 py-3 text-left"
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="truncate font-medium">{thread.title}</span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">
                      {thread.peerCard
                        ? `${ghost.isPeerConnected(thread.id) ? "Online" : "Offline"} · ${thread.messages.length}`
                        : `${thread.messages.length} sealed`}
                    </span>
                  </span>
                  <span className="truncate font-mono text-xs text-muted">
                    {thread.peerFp ? formatFingerprint(thread.peerFp).split(" · ").slice(0, 4).join(" · ") : "On this device"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function NewGhost({ onBack, onCreated }: { onBack: () => void; onCreated: (id: string) => void }) {
  const ghost = useGhost();
  const [kind, setKind] = useState<"note" | "chat">("note");
  const [title, setTitle] = useState("");
  const [peer, setPeer] = useState("");
  const [burn, setBurn] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const name = title.trim();
    if (name.length < 1) {
      setLocalError("Name this ghost.");
      return;
    }
    if (kind === "chat" && !peer.trim()) {
      setLocalError("Paste the other person’s ghost id.");
      return;
    }
    setLocalError(null);
    const id = await ghost.createThread({
      title: name,
      burnSec: burn,
      peerCard: kind === "chat" ? peer : null,
    });
    if (id) onCreated(id);
  }

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-2 px-2 pt-2">
        <button type="button" className="grid size-11 place-items-center" onClick={onBack} aria-label="Back">
          <ArrowLeft className="size-5" />
        </button>
        <h1 className="text-lg font-semibold">New ghost</h1>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ghost kind">
          {(
            [
              ["note", "Note"],
              ["chat", "Chat"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={kind === id}
              onClick={() => setKind(id)}
              className={`h-11 rounded-xl text-sm font-medium ${kind === id ? "bg-accent text-accent-ink" : "bg-elevated text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Field label="Name" name="title" value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} />
        {kind === "chat" ? (
          <>
            <p className="text-sm leading-5 text-muted">
              Paste the other person’s ghost id. They must also add your ghost id to connect.
            </p>
            <Area
              label="Their ghost id"
              name="peer"
              value={peer}
              spellCheck={false}
              className="font-mono text-xs"
              onChange={(e) => setPeer(e.target.value)}
              placeholder="ghost1.…"
            />
          </>
        ) : (
          <p className="text-sm leading-6 text-muted">
            Notes are sealed to this device only. There is no other reader.
          </p>
        )}
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted">After it is opened</p>
          <BurnPicker value={burn} onChange={setBurn} />
        </div>
        <ErrorNote text={localError ?? ghost.error} />
        <Button type="submit" className="w-full">
          Create
        </Button>
      </div>
    </form>
  );
}
