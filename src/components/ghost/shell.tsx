import { useEffect, useState } from "react";
import { Fingerprint, MessagesSquare, Send } from "lucide-react";
import { GhostProvider, useGhost } from "@/lib/ghost/session";
import { Chats, NewGhost } from "./chats";
import { Drop } from "./drop";
import { Gate } from "./gate";
import { Me } from "./me";
import { ThreadView } from "./thread";

function StatusBar() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    tick();
    const handle = window.setInterval(tick, 30_000);
    return () => window.clearInterval(handle);
  }, []);
  return (
    <div className="fake-status hidden h-8 items-center justify-between px-6 text-xs text-fg md:flex">
      <span className="tabular-nums">{time}</span>
      <span className="tracking-widest text-muted">GHOST</span>
      <span className="text-muted">LTE</span>
    </div>
  );
}

function Phone() {
  const ghost = useGhost();
  const [tab, setTab] = useState<"chats" | "drop" | "me">("chats");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const onPop = () => {
      setThreadId(null);
      setCreating(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function openThread(id: string, mode: "push" | "replace" = "push") {
    const state = { view: "thread" };
    if (mode === "replace") history.replaceState(state, "");
    else history.pushState(state, "");
    setCreating(false);
    setThreadId(id);
    setTab("chats");
  }

  function openCreate() {
    history.pushState({ view: "create" }, "");
    setCreating(true);
    setThreadId(null);
  }

  function back() {
    if (history.state && typeof history.state === "object" && "view" in history.state) {
      history.back();
      return;
    }
    setThreadId(null);
    setCreating(false);
  }

  const showNav = ghost.status === "open" && !threadId && !creating;

  return (
    <div className="phone-frame flex w-full flex-col bg-bg text-fg">
      <StatusBar />
      <div className="flex min-h-0 flex-1 flex-col">
        {ghost.status !== "open" ? (
          <Gate />
        ) : creating ? (
          <NewGhost onBack={back} onCreated={(id) => openThread(id, "replace")} />
        ) : threadId ? (
          <ThreadView threadId={threadId} onBack={back} />
        ) : tab === "drop" ? (
          <Drop onOpenThread={openThread} />
        ) : tab === "me" ? (
          <Me />
        ) : (
          <Chats onOpen={openThread} onCreate={openCreate} />
        )}
      </div>
      {showNav ? (
        <nav className="safe-b grid grid-cols-3 border-t border-border" aria-label="Primary">
          {(
            [
              ["chats", "Chats", MessagesSquare],
              ["drop", "Drop", Send],
              ["me", "Vault", Fingerprint],
            ] as const
          ).map(([id, label, Icon]) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={selected ? "page" : undefined}
                onClick={() => setTab(id)}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs ${selected ? "text-accent" : "text-muted"}`}
              >
                <Icon className="size-5" />
                {label}
              </button>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

export function GhostApp() {
  return (
    <GhostProvider>
      <Phone />
    </GhostProvider>
  );
}
