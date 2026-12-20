"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { codeSchema, emailSchema } from "@/lib/auth/validation";
import { supabaseBrowser } from "@/lib/supabase/client";

const inputClass =
  "h-14 w-full rounded-lg border border-line bg-surface px-4 text-[17px] outline-none focus:border-2 focus:border-accent";
const buttonClass =
  "display h-14 w-full rounded-lg bg-accent text-[22px] tracking-[0.04em] text-white disabled:opacity-60";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (error) return setError(error.message);
    setEmail(parsed.data);
    setCode("");
    setStep("code");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    const parsed = codeSchema.safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    setError(null);
    const { error } = await supabaseBrowser().auth.verifyOtp({
      email,
      token: parsed.data,
      type: "email",
    });
    if (error) {
      setBusy(false);
      return setError("That code didn't work. Check it, or send a new one.");
    }
    router.replace("/");
    router.refresh();
  }

  return step === "email" ? (
    <form onSubmit={sendCode} className="mt-8 flex flex-col gap-3" noValidate>
      <label htmlFor="email" className="label">Email</label>
      <input
        id="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={inputClass}
      />
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Sending…" : "Email me a code"}
      </button>
    </form>
  ) : (
    <form onSubmit={verify} className="mt-8 flex flex-col gap-3" noValidate>
      <label htmlFor="code" className="label">Code sent to {email}</label>
      <input
        id="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={7}
        required
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className={`${inputClass} display text-center !text-[34px] tracking-[0.3em]`}
      />
      {error && <p role="alert" className="text-sm font-semibold text-accent">{error}</p>}
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Checking…" : "Sign in"}
      </button>
      <div className="flex justify-between">
        <button type="button" onClick={() => { setStep("email"); setError(null); }} className="h-9 text-[13px] font-bold text-muted">
          Change email
        </button>
        <button type="button" disabled={busy} onClick={() => sendCode()} className="h-9 text-[13px] font-bold text-muted">
          Send a new code
        </button>
      </div>
    </form>
  );
}
