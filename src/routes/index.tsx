import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, Fingerprint, LockKeyhole, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { GhostApp } from "@/components/ghost/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-field text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 lg:px-16 lg:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 size-[28rem] rounded-full bg-accent/5 blur-3xl" />
      <aside className="relative mx-auto flex w-full max-w-xl flex-col justify-center px-5 pb-8 pt-10 lg:px-0 lg:py-0">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold tracking-[0.24em] text-accent uppercase">Ghost Chat</p>
          <span className="rounded-full border border-accent/30 bg-accent/5 px-2.5 py-1 text-[10px] font-medium tracking-wider text-accent uppercase">
            Version 0.1.1
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-[10px] font-medium tracking-wider text-muted uppercase">
            Prerelease
          </span>
        </div>
        <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Private messages. Your keys stay on your device.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-muted sm:text-lg">
          Ghost Chat is a privacy-focused messenger. Your vault is sealed locally, and message
          content is encrypted on your device before it is sent.
        </p>
        <ul className="mt-7 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <Fact
            icon={LockKeyhole}
            title="AES-256-GCM"
            body="Message content is encrypted before it leaves your device."
          />
          <Fact
            icon={ShieldCheck}
            title="Local vault"
            body="Your passphrase and private keys stay on this device."
          />
          <Fact
            icon={Fingerprint}
            title="Ghost ID"
            body="Exchange public IDs and verify fingerprints through a trusted channel."
          />
        </ul>
        <section id="how-it-works" className="mt-8 scroll-mt-8 rounded-3xl border border-border bg-surface/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Getting started</p>
              <h2 className="mt-2 text-xl font-semibold">How Ghost Chat works</h2>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-elevated text-accent">
              <MessageCircle className="size-5" />
            </span>
          </div>
          <ol className="mt-5 grid gap-4">
            <Step number="01" title="Seal your vault" body="Choose a codename and a strong passphrase. The vault is stored on this device." />
            <Step number="02" title="Share your Ghost ID" body="Open the Drop tab, copy your public ID, and exchange IDs with a person you trust. Compare fingerprints using a separate trusted channel." />
            <Step number="03" title="Create a chat" body="Choose New ghost → Chat, paste their Ghost ID, and ask them to add yours. Both devices need to be online for live peer-to-peer chat." />
            <Step number="04" title="Back up carefully" body="Use the Vault backup export and keep the encrypted file somewhere safe. Restoring requires the original passphrase." />
          </ol>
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
          <a href="/privacy" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent underline underline-offset-4">
            Read the privacy policy <ArrowDown className="size-4 rotate-[-45deg]" />
          </a>
        </section>
        <p className="mt-5 text-xs leading-5 text-muted">
          0.1.1 is a prerelease candidate. Encrypted offline delivery and push notifications still
          require production configuration and real-device testing. Do not rely on them as guaranteed delivery.
        </p>
      </aside>
      <section aria-label="Interactive Ghost Chat app preview" className="relative mx-auto flex w-full md:max-w-[420px] md:py-8 lg:max-w-none lg:py-0">
        <GhostApp />
      </section>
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
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-accent">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-6 text-muted">{body}</span>
      </span>
    </li>
  );
}

function Step({ number, title, body }: { number: string; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 font-mono text-xs text-accent">{number}</span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-1 block text-sm leading-6 text-muted">{body}</span>
      </span>
    </li>
  );
}
