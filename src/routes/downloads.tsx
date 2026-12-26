import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownToLine, Apple, Globe, Smartphone } from "lucide-react";

export const Route = createFileRoute("/downloads")({ component: Downloads });

function Downloads() {
  return (
    <main className="min-h-dvh bg-field px-5 py-12 text-fg">
      <div className="mx-auto max-w-3xl space-y-8">
        <a href="/" className="text-sm text-accent underline underline-offset-4">← Ghost Chat home</a>
        <header className="space-y-3">
          <p className="text-xs font-semibold tracking-[0.22em] text-accent uppercase">Developer: brijazg · Publisher: brijazg-apps · Copyright © 2026</p>
          <h1 className="text-4xl font-semibold tracking-tight">Ghost Chat downloads</h1>
          <p className="max-w-2xl leading-7 text-muted">Choose the platform. The live web preview is available now. Mobile package downloads will appear here after their builds and release checks are completed.</p>
        </header>
        <div className="grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-accent/40 bg-surface p-5">
            <Globe className="size-7 text-accent" />
            <h2 className="mt-4 text-lg font-semibold">Web app</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Open the current hosted Ghost Chat web app.</p>
            <a className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-ink" href="https://ghost-chat-1-r8bj.onrender.com/">Open web app</a>
          </article>
          <article className="rounded-2xl border border-border bg-surface p-5">
            <Smartphone className="size-7 text-muted" />
            <h2 className="mt-4 text-lg font-semibold">Android APK</h2>
            <p className="mt-2 text-sm leading-6 text-muted">No current verified APK release asset is published. A debug APK is for testing only; the Play Store package must be signed and validated.</p>
            <span className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-muted"><ArrowDownToLine className="size-4" /> Build pending</span>
          </article>
          <article className="rounded-2xl border border-border bg-surface p-5">
            <Apple className="size-7 text-muted" />
            <h2 className="mt-4 text-lg font-semibold">iPhone / iOS</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Native iOS App Store / TestFlight package is not published. You can add the web app to your iPhone Home Screen as a PWA shortcut.</p>
            <a className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-border px-4 py-3 text-sm font-semibold" href="/?install=1&platform=ios">iPhone install instructions</a>
          </article>
        </div>
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">Release status</h2>
          <p className="mt-2 text-sm leading-6 text-muted">Current project baseline: 0.1.1 release candidate. Google Play publication is not complete. Signing credentials, a fresh successful release build, device testing, Play Console declarations, store assets, and final privacy-policy verification are still required. Do not install builds from unofficial sources.</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <a className="text-accent underline" href="https://github.com/brijazg/Ghost-chat">GitHub repository</a>
            <a className="text-accent underline" href="mailto:brijazgapps@gmail.com">brijazgapps@gmail.com</a>
          </div>
        </section>
        <footer className="border-t border-border pt-5 text-xs text-muted">Developer: brijazg · Publisher: brijazg-apps · Copyright © 2026 brijazg-apps. All rights reserved. Contact: brijazgapps@gmail.com</footer>
      </div>
    </main>
  );
}
