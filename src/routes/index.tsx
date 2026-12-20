import { createFileRoute } from "@tanstack/react-router";
import { LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { GhostApp } from "@/components/ghost/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="min-h-dvh bg-field text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 lg:px-16 lg:py-10">
      <aside className="mx-auto flex w-full max-w-xl flex-col justify-center px-5 pb-7 pt-10 lg:px-0 lg:py-0">
        <img
          src="/ghostchat-banner.svg"
          alt="GhostChat — private, encrypted, connected"
          className="mb-6 w-full max-w-md rounded-2xl border border-white/10 shadow-2xl"
          width="1200"
          height="420"
        />
        <div className="flex items-center gap-3">
          <p className="text-sm font-semibold tracking-[0.24em] text-accent uppercase">Ghost Chat</p>
          <span className="rounded-full border border-accent/30 px-2.5 py-1 text-[10px] font-medium tracking-wider text-accent uppercase">
            Version 0.1.1
          </span>
        </div>
        <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Private messages. Your keys stay on your device.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-muted sm:text-lg">
          Ghost Chat is a messenger designed with privacy in mind. Messages are encrypted on your
          device, while the server is used to exchange encrypted data.
        </p>
        <ul className="mt-7 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <Fact
            icon={LockKeyhole}
            title="AES-256-GCM"
            body="Message content is encrypted before it is sent."
          />
          <Fact
            icon={ShieldCheck}
            title="Keys stay on your device"
            body="Your passphrase is never sent to the server."
          />
          <Fact
            icon={Smartphone}
            title="Ghost ID"
            body="Each Drop is addressed to a specific Ghost ID."
          />
        </ul>
        <p className="mt-6 text-xs leading-5 text-muted">
          Version 0.1.1 is a prerelease candidate and is still being tested. Review the current release notes and limitations before relying on it for sensitive communication.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            href="https://ghost-chat-1-r8bj.onrender.com"
            target="_blank"
            rel="noreferrer"
          >
            Open GhostChat
          </a>
          <a
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-fg transition hover:border-accent/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            href="https://github.com/brijazg/Ghost-chat"
            target="_blank"
            rel="noreferrer"
          >
            View source
          </a>
        </div>
        <a className="mt-4 inline-block text-sm text-accent underline underline-offset-4" href="/privacy">
          Privacy policy
        </a>
      </aside>
      <div className="mx-auto flex w-full md:max-w-[420px] md:py-8 lg:max-w-none lg:py-0">
        <GhostApp />
      </div>
    </main>
  );
}

function Fact({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof LockKeyhole;
  title: string;
  body: string;
}) {
  return (
    <li className="flex gap-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-accent">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-6 text-muted">{body}</span>
      </span>
    </li>
  );
}
