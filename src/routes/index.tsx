import { createFileRoute } from "@tanstack/react-router";
import { LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { GhostApp } from "@/components/ghost/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="min-h-dvh bg-field text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center lg:gap-16 lg:px-16 lg:py-10">
      <aside className="mx-auto flex w-full max-w-xl flex-col justify-center px-5 pb-7 pt-10 lg:px-0 lg:py-0">
        <div className="flex items-center gap-3">
          <p className="text-sm font-semibold tracking-[0.24em] text-accent uppercase">Ghost Chat</p>
          <span className="rounded-full border border-accent/30 px-2.5 py-1 text-[10px] font-medium tracking-wider text-accent uppercase">
            Alpha 0.0.5
          </span>
        </div>
        <h1 className="mt-5 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Privatne poruke. Ključevi ostaju na uređaju.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-7 text-muted sm:text-lg">
          Ghost Chat je messenger napravljen s naglaskom na privatnost. Poruke se šifriraju na
          uređaju, a poslužitelj služi za razmjenu šifriranih podataka.
        </p>
        <ul className="mt-7 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <Fact
            icon={LockKeyhole}
            title="AES-256-GCM"
            body="Sadržaj poruke šifrira se prije slanja."
          />
          <Fact
            icon={ShieldCheck}
            title="Ključevi na uređaju"
            body="Tajna fraza ne šalje se poslužitelju."
          />
          <Fact
            icon={Smartphone}
            title="Ghost ID"
            body="Drop je namijenjen određenom Ghost ID-u."
          />
        </ul>
        <p className="mt-6 text-xs leading-5 text-muted">
          Alpha verzija — aplikacija je u testiranju. Prije slanja osjetljivih podataka provjerite
          da koristite najnoviju verziju.
        </p>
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
