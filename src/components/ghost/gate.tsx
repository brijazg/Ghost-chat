import { useState, type FormEvent } from "react";
import { useGhost } from "@/lib/ghost/session";
import { Button, ErrorNote, Field, FingerprintText, Mark, SecretField } from "./ui";

const PRIVACY_URL = "https://ghost-chat-1-r8bj.onrender.com/privacy";

export function Gate() {
  const ghost = useGhost();
  if (ghost.status === "boot") return <Splash label="Sigurni messenger" />;
  if (ghost.status === "broken") return <Broken />;
  if (ghost.status === "locked") return <Unlock />;
  return <Create />;
}

function Splash({ label }: { label: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
      <Mark />
      <h1 className="text-3xl font-semibold">Ghost Chat</h1>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

function Create() {
  const ghost = useGhost();
  const [codename, setCodename] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [backupText, setBackupText] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const name = codename.trim();
    if (name.length < 2) {
      setLocalError("Ime mora imati najmanje 2 znaka.");
      return;
    }
    if (passphrase.length < 8) {
      setLocalError("Upotrijebi najmanje 8 znakova. Duga rečenica bolja je od jedne riječi.");
      return;
    }
    if (passphrase !== confirm) {
      setLocalError("Lozinke se ne podudaraju.");
      return;
    }
    setLocalError(null);
    await ghost.create(name, passphrase);
  }

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-8">
      <div className="mb-8 flex flex-col items-start gap-3">
        <Mark />
        <div>
          <h1 className="text-3xl font-semibold">Ghost Chat</h1>
          <p className="mt-1 text-sm text-muted">Tvoj privatni trezor postoji samo na ovom uređaju.</p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {ghost.notice ? <p className="text-sm text-accent">{ghost.notice}</p> : null}
        <Field
          label="Ime za chat"
          name="codename"
          autoComplete="nickname"
          maxLength={24}
          value={codename}
          onChange={(event) => setCodename(event.target.value)}
          placeholder="Ime koje će drugi vidjeti"
        />
        <SecretField
          label="Lozinka"
          name="new-passphrase"
          autoComplete="new-password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          placeholder="Ne pohranjuje se i ne može se vratiti."
        />
        <SecretField
          label="Potvrdi lozinku"
          name="confirm-passphrase"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
        <ErrorNote text={localError ?? ghost.error} />
        <Button type="submit" disabled={ghost.busy} className="w-full">
          {ghost.busy ? "Postavljam lozinku…" : "Zaključaj ovaj uređaj"}
        </Button>
        <div className="mt-4 rounded-2xl border border-border bg-surface p-3">
          <h2 className="text-sm font-semibold">Vrati šifriranu sigurnosnu kopiju</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Zalijepi cijelu Ghost Chat sigurnosnu kopiju izvezenu iz prethodne instalacije.
            Nakon uvoza otključaj je izvornom lozinkom.
          </p>
          <textarea
            aria-label="Šifrirana sigurnosna kopija trezora"
            value={backupText}
            onChange={(event) => setBackupText(event.target.value)}
            placeholder="Ovdje zalijepi ghostchat-vault-backup JSON"
            className="mt-3 min-h-28 w-full rounded-xl border border-border bg-field p-3 font-mono text-xs text-fg"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <Button
            type="button"
            variant="quiet"
            className="mt-2 w-full"
            disabled={ghost.busy || backupText.trim().length === 0}
            onClick={() => void ghost.importBackup(backupText)}
          >
            {ghost.busy ? "Vraćam kopiju…" : "Uvezi šifriranu kopiju"}
          </Button>
        </div>
      </div>
      <div className="mt-auto pt-8 text-xs leading-5 text-muted">
        <p>
          Lozinka i privatni ključevi ostaju na ovom uređaju. Poslužitelju za povezivanje šalju se
          samo privremeni podaci potrebni za pronalazak drugog uređaja na mreži. Sadržaj poruka
          šifrira se prije slanja.
        </p>
        <a className="mt-3 inline-block text-accent underline" href={PRIVACY_URL}>
          Pravila privatnosti
        </a>
        <p className="mt-4 text-[11px] text-muted">© 2026 brijazg-apps. Sva prava pridržana.</p>
      </div>
    </form>
  );
}

function Unlock() {
  const ghost = useGhost();
  const [passphrase, setPassphrase] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await ghost.unlock(passphrase);
  }

  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-8">
      <div className="mb-8 flex flex-col gap-3">
        <Mark />
        <div>
          <h1 className="text-3xl font-semibold">Otključaj trezor</h1>
          <p className="mt-1 text-sm text-muted">Na ovom uređaju nalazi se zaključani trezor.</p>
        </div>
        {ghost.fingerprint ? <FingerprintText hex={ghost.fingerprint} /> : null}
      </div>
      <div className="flex flex-col gap-4">
        <SecretField
          label="Lozinka"
          name="passphrase"
          autoComplete="current-password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
        />
        <ErrorNote text={ghost.error} />
        <Button type="submit" disabled={ghost.busy || passphrase.length === 0} className="w-full">
          {ghost.busy ? "Otključavam…" : "Otključaj"}
        </Button>
        <a className="text-center text-xs text-accent underline" href={PRIVACY_URL}>
          Pravila privatnosti
        </a>
      </div>
    </form>
  );
}

function Broken() {
  const ghost = useGhost();
  return (
    <div className="flex flex-1 flex-col justify-center gap-4 px-5">
      <Mark />
      <h1 className="text-3xl font-semibold">Trezor nije čitljiv</h1>
      <p className="text-sm leading-6 text-muted">
        Zaključani zapis na ovom uređaju je oštećen. Ne može se dešifrirati ni popraviti.
      </p>
      <Button variant="danger" onClick={ghost.shred}>
        Izbriši oštećeni trezor
      </Button>
      <a className="text-center text-xs text-accent underline" href={PRIVACY_URL}>
        Pravila privatnosti
      </a>
    </div>
  );
}
