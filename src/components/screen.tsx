import type { ReactNode } from "react";

/** Page heading in the Kit style: small label above a big Bebas title. */
export function ScreenHeader({ label, title, aside }: { label: string; title: string; aside?: ReactNode }) {
  return (
    <header className="flex items-end justify-between">
      <div>
        <div className="label">{label}</div>
        <h1 className="display mt-1 text-5xl uppercase leading-none">{title}</h1>
      </div>
      {aside}
    </header>
  );
}

/** Placeholder card for screens that later build steps fill in. */
export function ComingSoon({ step, children }: { step: string; children: ReactNode }) {
  return (
    <div className="card overflow-hidden">
      <div className="stripe h-2" />
      <div className="p-4">
        <div className="label">{step}</div>
        <p className="mt-2 text-[15px] text-muted">{children}</p>
      </div>
    </div>
  );
}
