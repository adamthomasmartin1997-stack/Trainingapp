"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "navy" | "outline" | "ghost";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-white display text-[22px] tracking-[0.04em] h-14",
  navy: "bg-navy text-white display text-[20px] tracking-[0.04em] h-12",
  outline: "border border-line text-muted text-[13px] font-bold h-10",
  ghost: "text-muted text-[13px] font-bold h-9",
};

export function Button({
  variant = "outline",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 disabled:opacity-50 ${variants[variant]} ${className}`}
    />
  );
}

export function Toggle({ on, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      className={`h-[38px] rounded-lg border px-3 text-[13px] font-bold ${
        on ? "border-accent bg-accent text-white" : "border-line text-muted"
      }`}
    >
      {children}
    </button>
  );
}

export function Chip({ tone = "soft", children }: { tone?: "soft" | "up" | "pr" | "navy"; children: ReactNode }) {
  const tones = {
    soft: "bg-soft text-muted",
    up: "bg-accent text-white",
    pr: "bg-peach text-peach-fg",
    navy: "bg-navy text-white",
  };
  return (
    <span className={`inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-[6px] px-2 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Bottom sheet. Closes on the backdrop and Escape. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-navy/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-[480px] flex-col rounded-t-[14px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 className="display text-3xl uppercase">{title}</h2>
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
        <div className="flex-1 overflow-y-auto px-4">{children}</div>
      </div>
    </div>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm font-semibold text-accent">
      {error instanceof Error ? error.message : String(error)}
    </p>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p className="py-6 text-center text-sm text-muted">{label}</p>;
}

/** ↑ arrows from History: green = heavier, orange = more reps. */
export function UpArrow({ kind }: { kind: "weight" | "reps" }) {
  return (
    <span
      aria-label={kind === "weight" ? "weight went up" : "reps went up"}
      title={kind === "weight" ? "Weight went up" : "Reps went up"}
      className={`display text-xl leading-none ${kind === "weight" ? "text-up" : "text-accent"}`}
    >
      ↑
    </span>
  );
}
