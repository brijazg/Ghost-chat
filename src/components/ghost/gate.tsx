import { useState, type FormEvent } from "react";
import { useGhost } from "@/lib/ghost/session";
import { Button, ErrorNote, Field, FingerprintText, Mark, SecretField } from "./ui";

const PRIVACY_URL = "https://ghost-chat-1-r8bj.onrender.com/privacy";

export function Gate() {
  const ghost = useGhost();
  if (ghost.status === "boot") return <Splash label="Sealed messenger" />;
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
      setLocalError("Codename needs at least 2 characters.");
      return;
    }
    if (passphrase.length < 8) {
      setLocalError("Use at least 8 characters. A sentence is stronger than a word.");
      return;
    }
    if (passphrase !== confirm) {
      setLocalError("The two passphrases do not match.");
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
          <p className="mt-1 text-sm text-muted">A vault that does not exist anywhere else.</p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        {ghost.notice ? <p className="text-sm text-accent">{ghost.notice}</p> : null}
        <Field
          label="Codename"
          name="codename"
          autoComplete="nickname"
          maxLength={24}
          value={codename}
          onChange={(event) => setCodename(event.target.value)}
          placeholder="How should others identify you?"
        />
        <SecretField
          label="Passphrase"
          name="new-passphrase"
          autoComplete="new-password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          placeholder="Not stored. Not recoverable."
        />
        <SecretField
          label="Confirm passphrase"
          name="confirm-passphrase"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
        <ErrorNote text={localError ?? ghost.error} />
        <Button type="submit" disabled={ghost.busy} className="w-full">
          {ghost.busy ? "Stretching passphrase…" : "Seal this device"}
        </Button>
        <div className="mt-5 rounded-3xl border border-border bg-surface/95 p-4 shadow-lg shadow-black/20 ring-1 ring-sky-400/10">
          <h2 className="text-sm font-semibold">Restore an encrypted backup</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Paste the complete Ghost Chat backup exported from your previous installation.
            After importing, unlock it with the original passphrase.
          </p>
          <textarea
            aria-label="Encrypted vault backup"
            value={backupText}
            onChange={(event) => setBackupText(event.target.value)}
            placeholder="Paste ghostchat-vault-backup JSON here"
            className="mt-4 min-h-32 w-full rounded-2xl border border-border bg-bg/80 p-4 font-mono text-xs leading-6 text-fg placeholder:text-muted/80 focus:border-accent focus:ring-2 focus:ring-accent/20"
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
            {ghost.busy ? "Restoring…" : "Import encrypted backup"}
          </Button>
        </div>
      </div>
      <div className="mt-auto pt-8 text-xs leading-5 text-muted">
        <p>
          Your passphrase and private keys stay on this device. Temporary connection details are sent
          to the signaling server to find another online device. Message content is encrypted before
          it is sent.
        </p>
        <a className="mt-3 inline-block text-accent underline" href={PRIVACY_URL}>
          Privacy policy
        </a>
        <p className="mt-4 text-[11px] text-muted">Created by brijaZG · © 2026 brijaZG. All rights reserved.</p>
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
          <h1 className="text-3xl font-semibold">Unseal</h1>
          <p className="mt-1 text-sm text-muted">This device is holding a vault.</p>
        </div>
        {ghost.fingerprint ? <FingerprintText hex={ghost.fingerprint} /> : null}
      </div>
      <div className="flex flex-col gap-4">
        <SecretField
          label="Passphrase"
          name="passphrase"
          autoComplete="current-password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
        />
        <ErrorNote text={ghost.error} />
        <Button type="submit" disabled={ghost.busy || passphrase.length === 0} className="w-full">
          {ghost.busy ? "Stretching passphrase…" : "Unseal"}
        </Button>
        <a className="text-center text-xs text-accent underline" href={PRIVACY_URL}>
          Privacy policy
        </a>
        <p className="pt-6 text-center text-[11px] text-muted">Created by brijaZG · © 2026 brijaZG. All rights reserved.</p>
      </div>
    </form>
  );
}

function Broken() {
  const ghost = useGhost();
  return (
    <div className="flex flex-1 flex-col justify-center gap-4 px-5">
      <Mark />
      <h1 className="text-3xl font-semibold">Vault unreadable</h1>
      <p className="text-sm leading-6 text-muted">
        The sealed record on this device is damaged. It cannot be decrypted, and it cannot be
        repaired.
      </p>
      <Button variant="danger" onClick={ghost.shred}>
        Erase damaged vault
      </Button>
      <a className="text-center text-xs text-accent underline" href={PRIVACY_URL}>
        Privacy policy
      </a>
      <p className="text-center text-[11px] text-muted">Created by brijaZG · © 2026 brijaZG. All rights reserved.</p>
    </div>
  );
}
