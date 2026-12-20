import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · Training Log" };

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[420px] flex-col px-5 pb-10 pt-[max(48px,env(safe-area-inset-top))]">
      <div className="stripe h-2 w-16 rounded-sm" />
      <div className="label mt-6">Training Log</div>
      <h1 className="display mt-1 text-6xl uppercase leading-none">Sign in</h1>
      <p className="mt-2 text-[15px] text-muted">
        We&apos;ll email you a 6-digit code. No password needed.
      </p>
      <LoginForm />
    </div>
  );
}
