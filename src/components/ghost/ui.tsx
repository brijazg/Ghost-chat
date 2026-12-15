import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { formatFingerprint } from "@/lib/ghost/crypto";

export const BURNS = [
  { id: "keep", label: "Keep", sec: null },
  { id: "5", label: "5s", sec: 5 },
  { id: "30", label: "30s", sec: 30 },
  { id: "300", label: "5 min", sec: 300 },
] as const;

export function Mark({ className = "size-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" className="fill-elevated" />
      <path
        className="fill-accent"
        d="M32 14c-8.4 0-15 6.2-15 15.2V46c0 2.2 2.4 3.4 4.1 2.1L24 45.2l2.6 3.4c1.2 1.6 3.6 1.6 4.8 0L34 45.2l2.9 2.9c1.7 1.3 4.1.1 4.1-2.1V29.2C41 20.2 40.4 14 32 14z"
      />
      <circle cx="26.5" cy="31" r="2.1" className="fill-bg" />
      <circle cx="37.5" cy="31" r="2.1" className="fill-bg" />
    </svg>
  );
}

const buttonStyles = {
  primary: "bg-accent text-accent-ink",
  quiet: "border border-border bg-elevated text-fg",
  danger: "bg-danger text-danger-ink",
} as const;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return (
    <button
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition active:scale-95 disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      {...props}
    />
  );
}

const controlClass =
  "w-full rounded-xl border border-border bg-surface px-3 text-base text-fg outline-none placeholder:text-muted";

export function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = props.id ?? props.name ?? label;
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted" htmlFor={id}>
      {label}
      <input id={id} className={`${controlClass} h-12`} {...props} />
    </label>
  );
}

export function SecretField({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const id = props.id ?? props.name ?? label;
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted" htmlFor={id}>
      {label}
      <span className="flex h-12 items-center rounded-xl border border-border bg-surface pr-1">
        <input
          id={id}
          {...props}
          type={visible ? "text" : "password"}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-fg outline-none placeholder:text-muted"
        />
        <button
          type="button"
          className="grid size-11 place-items-center rounded-lg text-muted"
          aria-label={visible ? "Hide passphrase" : "Show passphrase"}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </span>
    </label>
  );
}

export function Area({
  label,
  className = "",
  ...props
}: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = props.id ?? props.name ?? label;
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted" htmlFor={id}>
      {label}
      <textarea
        id={id}
        className={`${controlClass} min-h-28 resize-none py-3 ${className}`}
        {...props}
      />
    </label>
  );
}

export function ErrorNote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="rounded-xl border border-danger bg-surface px-3 py-2 text-sm text-danger">
      {text}
    </p>
  );
}

export function BurnPicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (sec: number | null) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Burn timer">
      {BURNS.map((burn) => {
        const selected = burn.sec === value;
        return (
          <button
            key={burn.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(burn.sec)}
            className={`h-11 rounded-xl text-sm font-medium ${selected ? "bg-accent text-accent-ink" : "bg-elevated text-muted"}`}
          >
            {burn.label}
          </button>
        );
      })}
    </div>
  );
}

export function FingerprintText({ hex }: { hex: string }) {
  return <p className="font-mono text-sm leading-6 text-accent">{formatFingerprint(hex)}</p>;
}

export function Screen({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer ? <div className="safe-b border-t border-border px-4 pt-3">{footer}</div> : null}
    </div>
  );
}

export function formatWhen(ts: number): string {
  if (!ts) return "";
  return new Date(ts).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
