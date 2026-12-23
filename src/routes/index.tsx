import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, Fingerprint, Heart, LockKeyhole, MessageCircle, ShieldCheck } from "lucide-react";
import { GhostApp } from "@/components/ghost/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="relative min-h-dvh overflow-hidden bg-field text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 lg:px-16 lg:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 size-[28rem] rounded-full bg-accent/5 blur-3xl" />
      <aside className="relative mx-auto flex w-full max-w-xl flex-col justify-center px-5 pb-8 pt-10 lg:px-0 lg:py-0">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold tracking-[0.24em] text-accent uppercase">Ghost Chat</p>
          <span className="rounded-full border border-accent/30 bg-accent/5 px-2.5 py-1 text-[10px] font-medium tracking-wider text-accent uppercase">Private messenger</span>
        </div>
        <p className="mt-2 text-[11px] text-muted">Created by brijaZG · Copyright © 2026</p>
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

        <section id="pricing" className="mt-8 scroll-mt-8 rounded-3xl border border-border bg-surface/90 p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">Choose your version</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-border bg-elevated p-4">
              <p className="text-xs font-semibold tracking-widest text-accent uppercase">Trial</p>
              <h2 className="mt-2 text-2xl font-semibold">7 days free</h2>
              <p className="mt-2 text-sm leading-6 text-muted">Planned trial limits: up to 5 minutes per chat session. Trial data-clearing on sign-out is not implemented or verified yet.</p>
              <a href="#app-preview" className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-ink">Open trial preview</a>
            </article>
            <article className="rounded-2xl border border-accent/40 bg-surface p-4">
              <p className="text-xs font-semibold tracking-widest text-accent uppercase">Full version</p>
              <h2 className="mt-2 text-2xl font-semibold">$4.99 USD <span className="text-sm font-normal text-muted">one-time</span></h2>
              <p className="mt-2 text-sm leading-6 text-muted">Planned lifetime version. Purchase and entitlement are not active in this preview.</p>
              <ul className="mt-3 space-y-1 text-xs leading-5 text-muted">
                <li>• Full chat experience</li>
                <li>• Enhanced encryption: not implemented or independently verified</li>
                <li>• 24/7 and live-chat support: not currently available</li>
              </ul>
              <button type="button" disabled aria-disabled="true" className="mt-4 w-full cursor-not-allowed rounded-xl border border-border px-4 py-3 text-sm font-semibold text-muted opacity-70">Paid version coming after Play Billing setup</button>
            </article>
          </div>
          <p className="mt-4 text-xs leading-5 text-muted">For a Google Play release, digital app features must use Google Play Billing unless an approved policy exception or enrolled EEA program applies. Revolut is kept separate as a voluntary development donation only; it does not unlock features.</p>
          <a href="https://revolut.me/krunos70u8" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm font-semibold text-accent transition hover:bg-accent/15">
            <Heart className="size-4" /> Donate to support development
          </a>
          <p className="mt-2 text-center text-xs text-muted">Voluntary donation only. It does not purchase or unlock any app feature.</p>
        </section>
        <nav aria-label="Project links" className="mt-4 flex flex-wrap gap-3 text-sm">
          <a href="https://github.com/brijazg/Ghost-chat" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">Source code &amp; README</a>
          <a href="https://github.com/brijazg/Ghost-chat/releases" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">Android builds (GitHub Releases)</a>
          <a href="https://ghost-chat-1-r8bj.onrender.com" target="_blank" rel="noopener noreferrer" className="text-accent underline underline-offset-4">Signaling service</a>
        </nav>
        <p className="mt-2 text-xs leading-5 text-muted">The Android release page is a placeholder for future signed builds; the current prerelease has no downloadable APK/AAB asset.</p>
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
          <a href="/privacy" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-accent underline underline-offset-4">
            Read the privacy policy <ArrowDown className="size-4 rotate-[-45deg]" />
          </a>
        </section>
        <p className="mt-5 text-xs leading-5 text-muted">Created by <strong>brijaZG</strong>. Copyright © 2026 brijaZG. All rights reserved for original project material. Offline delivery and notifications still require production configuration and real-device testing.</p>
      </aside>
      <section id="app-preview" aria-label="Interactive Ghost Chat app preview" className="relative mx-auto flex w-full md:max-w-[420px] md:py-8 lg:max-w-none lg:py-0">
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
