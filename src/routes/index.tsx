import { createFileRoute } from "@tanstack/react-router";
import { LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { GhostApp } from "@/components/ghost/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="min-h-dvh bg-field text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 lg:px-16 lg:py-10">
      <aside className="hidden max-w-xl flex-col justify-center lg:flex">
        <p className="text-sm font-medium tracking-widest text-accent uppercase">Ghost Chat</p>
        <h1 className="mt-3 text-5xl font-semibold">Messages that do not open.</h1>
        <p className="mt-4 max-w-md text-lg leading-7 text-muted">
          An Android messenger. The passphrase never leaves the phone, and ciphertext is all that
          gets stored.
        </p>
        <ul className="mt-8 flex flex-col gap-4">
          <Fact icon={LockKeyhole} title="AES-256-GCM" body="Every message is sealed before it is written down." />
          <Fact
            icon={ShieldCheck}
            title="No server key"
            body="PBKDF2, 600,000 rounds, wraps an ECDH key that stays on the device."
          />
          <Fact
            icon={Smartphone}
            title="Drops, not uploads"
            body="A drop is ciphertext addressed to one ghost id. The wrong key fails the tag."
          />
        </ul>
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
