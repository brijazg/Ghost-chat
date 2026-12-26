import { useEffect, useState } from "react";
import { useGhost } from "@/lib/ghost/session";
import { exportVaultBackup, proveSeal } from "@/lib/ghost/vault";
import { copyText, shareText } from "@/lib/ghost/share";
import { Button, ErrorNote, Field, FingerprintText } from "./ui";

type GhostBillingBridge = { buyFullVersion?: () => void; restorePurchases?: () => void; enableBiometricLock?: () => void; disableBiometricLock?: () => void; isBiometricLockEnabled?: () => boolean };
function billingBridge() { return (window as unknown as { GhostAndroid?: GhostBillingBridge & { refreshBilling?: () => void } }).GhostAndroid; }
type BillingPurchase = { productId?: string; purchaseToken?: string };

export function Me() {
  const ghost = useGhost();
  const [sample, setSample] = useState("meet at the north stair");
  const [proof, setProof] = useState<{ ciphertext: string; opened: string; tamperRejected: boolean } | null>(
    null,
  );
  const [running, setRunning] = useState(false);
  const [armed, setArmed] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [idNotice, setIdNotice] = useState<string | null>(null);
  const [billingMessage, setBillingMessage] = useState("Provjera dostupnosti Google Playa…");
  const [billingPrice, setBillingPrice] = useState("4,99 €");
  const [lifetimeActive, setLifetimeActive] = useState(false);
  const [trialMessage, setTrialMessage] = useState("Provjera probnog razdoblja…");
  const [biometricEnabled, setBiometricEnabled] = useState(() => billingBridge()?.isBiometricLockEnabled?.() ?? false);
  const [securityMessage, setSecurityMessage] = useState("");

  useEffect(() => {
    let active = true;
    if (ghost.fingerprint) {
      void fetch("/api/billing/trial", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ op: "start", fingerprint: ghost.fingerprint }),
      }).then(async (response) => {
        const result = await response.json() as { allowed?: boolean; premium?: boolean; trialRemainingMs?: number; error?: string };
        if (!active) return;
        if (result.premium) { setLifetimeActive(true); setTrialMessage("Puna verzija je aktivna."); }
        else if (result.allowed && result.trialRemainingMs) {
          const days = Math.ceil(result.trialRemainingMs / 86400000);
          setTrialMessage("Probno razdoblje: još " + days + " dana. Svaki razgovor traje do 5 minuta.");
        } else setTrialMessage(result.error || "Probno razdoblje nije dostupno.");
      }).catch(() => { if (active) setTrialMessage("Probno razdoblje zahtijeva internetsku vezu."); });
    }
    const verify = async (purchase: BillingPurchase) => {
      if (purchase.productId !== "ghostchat_full_lifetime" || !purchase.purchaseToken) return;
      setBillingMessage("Google Play kupnja se provjerava…");
      try {
        const response = await fetch("/api/billing/verify", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...purchase, fingerprint: ghost.fingerprint }),
        });
        const result = await response.json() as { verified?: boolean; error?: string };
        if (!active) return;
        if (response.ok && result.verified) {
          localStorage.setItem("ghostchat.billing.purchaseToken", purchase.purchaseToken!);
          setLifetimeActive(true);
          setBillingMessage("Puna verzija je aktivirana putem Google Playa.");
          setTrialMessage("Puna verzija je aktivna.");
        } else {
          setLifetimeActive(false);
          setBillingMessage(result.error || "Kupnja nije potvrđena. Pokušaj vrati kupnju.");
        }
      } catch {
        if (active) setBillingMessage("Nije moguće provjeriti kupnju. Provjeri internetsku vezu.");
      }
    };
    const onSecurityEnabled = () => { setBiometricEnabled(true); setSecurityMessage("Zaključavanje aplikacije je uključeno."); };
    const onSecurityDisabled = () => { setBiometricEnabled(false); setSecurityMessage("Zaključavanje aplikacije je isključeno."); };
    const onSecurityError = (event: Event) => setSecurityMessage((event as CustomEvent<{message?:string}>).detail?.message || "Biometrija nije dostupna.");
    const onPurchase = (event: Event) => { void verify((event as CustomEvent<BillingPurchase>).detail); };
    const onReady = (event: Event) => {
      const price = (event as CustomEvent<{message?: string}>).detail?.message;
      if (active) { setBillingPrice(price || "4,99 €"); setBillingMessage("Google Play naplata je dostupna."); }
    };
    const onError = (event: Event) => {
      const detail = (event as CustomEvent<{message?: string}>).detail;
      if (active) setBillingMessage(detail?.message || "Google Play naplata trenutačno nije dostupna.");
    };
    const onInfo = (event: Event) => {
      const detail = (event as CustomEvent<{message?: string}>).detail;
      if (active) setBillingMessage(detail?.message || "Nema dodatnih informacija o kupnji.");
    };
    window.addEventListener("ghostchat:security-enabled", onSecurityEnabled);
    window.addEventListener("ghostchat:security-disabled", onSecurityDisabled);
    window.addEventListener("ghostchat:security-error", onSecurityError);
    window.addEventListener("ghostchat:billing-purchase", onPurchase);
    window.addEventListener("ghostchat:billing-ready", onReady);
    window.addEventListener("ghostchat:billing-error", onError);
    window.addEventListener("ghostchat:billing-info", onInfo);
    billingBridge()?.refreshBilling?.();
    billingBridge()?.refreshBilling?.();
    const savedToken = localStorage.getItem("ghostchat.billing.purchaseToken");
    if (savedToken) void verify({ productId: "ghostchat_full_lifetime", purchaseToken: savedToken });
    return () => {
      active = false;
      window.removeEventListener("ghostchat:security-enabled", onSecurityEnabled);
      window.removeEventListener("ghostchat:security-disabled", onSecurityDisabled);
      window.removeEventListener("ghostchat:security-error", onSecurityError);
      window.removeEventListener("ghostchat:billing-purchase", onPurchase);
      window.removeEventListener("ghostchat:billing-ready", onReady);
      window.removeEventListener("ghostchat:billing-error", onError);
      window.removeEventListener("ghostchat:billing-info", onInfo);
    };
  }, [ghost.fingerprint]);

  async function copyGhostId() {
    if (!ghost.vault?.card) return;
    const copied = await copyText(ghost.vault.card);
    setIdNotice(copied ? "Ghost ID copied." : "Could not copy the Ghost ID.");
  }

  async function shareGhostId() {
    if (!ghost.vault?.card) return;
    const result = await shareText("My Ghost Chat ID", ghost.vault.card);
    setIdNotice(
      result === "shared"
        ? "Share sheet opened."
        : result === "copied"
          ? "Sharing is unavailable. Ghost ID copied instead."
          : "Sharing was cancelled or unavailable.",
    );
  }

  async function exportBackup() {
    if (!lifetimeActive) { setIdNotice("Izvoz sigurnosne kopije dostupan je u Full verziji."); return; }
    if (!ghost.vault) return;
    const result = await shareText("Ghost Chat encrypted vault backup", exportVaultBackup(ghost.vault));
    setIdNotice(
      result === "shared"
        ? "Backup share sheet opened. Save the full text in a secure place."
        : result === "copied"
          ? "Backup copied. Save it in a secure place."
          : "Backup export was cancelled or unavailable.",
    );
  }

  async function runProof() {
    if (!lifetimeActive) { setLocalError("Napredna provjera sefa dostupna je u Full verziji."); return; }
    if (!ghost.vault || !sample.trim()) return;
    setRunning(true);
    setLocalError(null);
    try {
      setProof(await proveSeal(ghost.vault, sample.trim()));
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "The proof failed.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6">
      <p className="text-xs tracking-widest text-accent uppercase">This device</p>
      <h1 className="text-2xl font-semibold">{ghost.vault?.codename}</h1>
      <div className="mt-4 rounded-2xl border border-border bg-surface p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">My Ghost ID</p>
          <span className="text-[10px] tracking-wider text-accent">PUBLIC KEY</span>
        </div>
        <p className="mt-2 break-all font-mono text-xs leading-5 text-fg">{ghost.vault?.card}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="quiet" onClick={() => void copyGhostId()}>
            Copy ID
          </Button>
          <Button onClick={() => void shareGhostId()}>Share ID</Button>
        </div>
        {idNotice ? (
          <p role="status" aria-live="polite" className="mt-2 text-xs text-accent">
            {idNotice}
          </p>
        ) : null}
        <p className="mt-2 text-xs leading-5 text-muted">
          Share this ID so another person can add you. It contains your public encryption keys,
          never your private keys or passphrase. It stays the same for this vault.
        </p>
      </div>
      <div className="mt-3 rounded-2xl border border-border bg-surface p-3">
        <p className="text-xs text-muted">Safety code</p>
        {ghost.fingerprint ? <FingerprintText hex={ghost.fingerprint} /> : null}
        <p className="mt-2 text-xs leading-5 text-muted">
          First 16 bytes of SHA-256 over your public key. Read it aloud. A mismatch means you are
          not looking at the same ghost.
        </p>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Zaključavanje aplikacije</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Koristi Androidovu biometrijsku provjeru: otisak prsta ili prepoznavanje lica ako ih uređaj podržava. GhostChat ne snima, ne prenosi i ne sprema fotografiju lica.</p>
        <Button className="mt-3 w-full" variant="quiet" onClick={() => biometricEnabled ? billingBridge()?.disableBiometricLock?.() : billingBridge()?.enableBiometricLock?.()}>
          {biometricEnabled ? "Isključi biometrijsko zaključavanje" : "Uključi biometrijsko zaključavanje"}
        </Button>
        <p role="status" className="mt-2 text-xs text-muted">{securityMessage || (biometricEnabled ? "Zaključavanje je uključeno." : "Zaključavanje je isključeno.")}</p>
      </section>

      <section className="mt-6 rounded-2xl border border-sky-400/30 bg-surface p-4 shadow-lg shadow-black/20">
        <p className="text-xs font-semibold tracking-widest text-accent uppercase">GhostChat premium</p>
        <h2 className="mt-1 text-lg font-semibold">Puna verzija — ${billingPrice} jednokratno</h2>
        <p className="mt-2 text-sm leading-6 text-muted">7 dana probnog razdoblja, uz najviše 5 minuta po razgovoru. Nakon toga puna verzija dostupna je jednokratnom kupnjom. Kupnja se obrađuje isključivo putem Google Play Billinga.</p>
        <p className="mt-2 text-xs text-accent">{trialMessage}</p>
        <p role="status" aria-live="polite" className="mt-2 text-xs text-accent">{lifetimeActive ? "✓ " : ""}{billingMessage}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={() => billingBridge()?.buyFullVersion?.()} disabled={lifetimeActive}>
            {lifetimeActive ? "Puna verzija aktivna" : "Kupi punu verziju"}
          </Button>
          <Button variant="quiet" onClick={() => billingBridge()?.restorePurchases?.()}>
            Vrati kupnju
          </Button>
        </div>
        {!billingBridge() ? <p className="mt-2 text-xs text-muted">Naplata je dostupna samo u Android aplikaciji instaliranoj iz Google Play testiranja.</p> : null}
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Trial i Full — što je uključeno?</h2>
        <h3 className="mt-3 font-semibold text-accent">TRIAL — 7 dana</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Osnovni privatni chat i slanje poruka.</li>
          <li>Najviše 5 minuta razgovora po kontaktu.</li>
          <li>Osnovni Ghost ID i lokalni sef.</li>
          <li>Bez izvoza i vraćanja sigurnosne kopije te bez naprednih opcija.</li>
        </ul>
        <h3 className="mt-4 font-semibold text-accent">FULL — jednokratna kupnja</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Bez isteka Triala i bez vremenskog ograničenja razgovora.</li>
          <li>Izvoz i vraćanje šifrirane sigurnosne kopije.</li>
          <li>Dijeljenje Ghost ID-a i napredne kontrole razgovora.</li>
          <li>Poruke koje nestaju i vraćanje kupnje putem Google Playa.</li>
        </ul>
        <p className="mt-3 text-xs text-muted">Ovo je planirana podjela; sve funkcije moraju biti tehnički ograničene i testirane prije objave.</p>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-3">
        <h2 className="text-lg font-semibold">Move to a new installation</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          Export an encrypted copy of this vault before changing or reinstalling the app. The backup
          still requires your original passphrase. Keep it private and do not send it to anyone.
        </p>
        <Button className="mt-3 w-full" variant="quiet" onClick={() => void exportBackup()}>
          Export encrypted vault backup
        </Button>
      </section> : <p className="mt-6 rounded-xl border border-border p-3 text-sm text-muted">Izvoz i vraćanje šifrirane sigurnosne kopije otključavaju se u Full verziji.</p>}

      {lifetimeActive ? <section className="mt-6 flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Prove the seal</h2>
        <p className="text-sm leading-6 text-muted">
          Ghost Chat encrypts this line to your own key, opens it, then flips one byte. A wrong
          byte must fail the authentication tag. There is no master key.
        </p>
        <Field label="Sample" name="sample" value={sample} onChange={(event) => setSample(event.target.value)} />
        <Button variant="quiet" onClick={() => void runProof()} disabled={running}>
          {running ? "Sealing…" : "Run the proof"}
        </Button>
        {proof ? (
          <div className="rounded-2xl border border-border bg-elevated p-3 text-sm">
            <p className="text-xs text-muted">Ciphertext</p>
            <p className="mt-1 max-h-28 overflow-y-auto font-mono text-xs break-all text-fg">
              {proof.ciphertext}
            </p>
            <p className="mt-3 text-xs text-muted">Opened</p>
            <p className="mt-1">{proof.opened}</p>
            <p className="mt-3 text-accent">
              {proof.tamperRejected
                ? "Tampered byte rejected."
                : "Tamper was not rejected. Do not trust this build."}
            </p>
          </div>
        ) : null}
        <ErrorNote text={localError} />
      </section> : null}

      <section className="mt-6 flex flex-col gap-2 text-sm leading-6 text-muted">
        <h2 className="text-lg font-semibold text-fg">What is stored</h2>
        <p>Passphrase stretched with PBKDF2-SHA-256, 600,000 rounds.</p>
        <p>Private keys wrapped with AES-256-GCM. They are not extractable while unlocked.</p>
        <p>Each message uses a fresh P-256 key, HKDF-SHA-256, then AES-256-GCM.</p>
        <p>Drops are signed with ECDSA P-256. A changed byte fails closed.</p>
      </section>

      <div className="mt-6 border-t border-border pt-4">
        <a
          className="text-sm text-accent underline"
          href="https://ghost-chat-1-r8bj.onrender.com/privacy"
        >
          Privacy policy
        </a>
      </div>
      <div className="mt-6 flex flex-col gap-2">
        <Button variant="quiet" onClick={ghost.lock}>
          Lock
        </Button>
        <Button variant="quiet" onClick={ghost.endTrial}>
          End trial &amp; clear chats
        </Button>
        {armed ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-danger p-3">
            <p className="text-sm text-danger">Type SHRED. This forgets the vault forever.</p>
            <Field
              label="Confirm"
              name="shred"
              value={phrase}
              autoComplete="off"
              onChange={(event) => setPhrase(event.target.value)}
            />
            <Button
              variant="danger"
              disabled={phrase !== "SHRED"}
              onClick={() => {
                ghost.shred();
              }}
            >
              Shred vault
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setArmed(true)}>
            Shred vault
          </Button>
        )}
      </div>
    </div>
  );
}
