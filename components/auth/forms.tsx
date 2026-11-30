"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { loginAction, signupAction, type AuthState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/primitives";

/** Password input with a show/hide toggle — fewer typos, fewer failed sign-ins. */
function PasswordInput({ value, onChange, autoComplete, minLength, name = "password" }: { value: string; onChange: (v: string) => void; autoComplete: string; minLength?: number; name?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input name={name} type={show ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete} placeholder="••••••••" value={value} onChange={(e) => onChange(e.target.value)} className="pr-11" />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-ink">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function ErrorNote({ state, onSwitch }: { state: AuthState; onSwitch: (m: "login" | "signup") => void }) {
  if (!state?.error) return null;
  return (
    <p role="alert" className="rounded-[10px] bg-danger-50 px-3.5 py-2.5 text-sm text-danger">
      {state.error}
      {state.switchTo && (
        <>
          {" "}
          <button type="button" onClick={() => onSwitch(state.switchTo!)} className="font-semibold underline underline-offset-2">
            {state.switchTo === "login" ? "Go to log in" : "Create an account"}
          </button>
        </>
      )}
    </p>
  );
}

/**
 * Values live in React state, so nothing the person typed is ever wiped when the server answers
 * (a React 19 form action resets uncontrolled fields after every submit).
 */
export function LoginForm({ next, onSwitch, autoFocus, defaultEmail = "" }: { next: string; onSwitch: (m: "login" | "signup") => void; autoFocus?: boolean; defaultEmail?: string }) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [state, setState] = useState<AuthState>();
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => setState(await loginAction(undefined, fd)));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <ErrorNote state={state} onSwitch={onSwitch} />
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={autoFocus} />
      </Field>
      <Field label="Password">
        <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
      </Field>
      <Button className="w-full" size="lg" disabled={pending}>
        {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Logging in…</> : "Log in"}
      </Button>
    </form>
  );
}

export function SignupForm({ next, role, onSwitch, cta, autoFocus, showPhone = true }: { next: string; role: "seeker" | "seller"; onSwitch: (m: "login" | "signup") => void; cta?: string; autoFocus?: boolean; showPhone?: boolean }) {
  const [v, setV] = useState({ name: "", email: "", phone: "", password: "" });
  const [state, setState] = useState<AuthState>();
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v) => (val: string) => setV((s) => ({ ...s, [k]: val }));

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => setState(await signupAction(undefined, fd)));
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="role" value={role} />
      <ErrorNote state={state} onSwitch={onSwitch} />
      <Field label="Full name">
        <Input name="name" required autoComplete="name" placeholder="Your name" value={v.name} onChange={(e) => set("name")(e.target.value)} autoFocus={autoFocus} />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" value={v.email} onChange={(e) => set("email")(e.target.value)} />
      </Field>
      {showPhone && (
        <Field label="Mobile (optional)" hint="Stays hidden until you choose to share it.">
          <Input name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" value={v.phone} onChange={(e) => set("phone")(e.target.value)} />
        </Field>
      )}
      <Field label="Password" hint="At least 8 characters.">
        <PasswordInput value={v.password} onChange={set("password")} minLength={8} autoComplete="new-password" />
      </Field>
      <Button className="w-full" size="lg" variant="accent" disabled={pending}>
        {pending ? <><Loader2 className="h-4 w-4 animate-spin" /> Creating your account…</> : (cta ?? (role === "seller" ? "Create seller account" : "Create account"))}
      </Button>
    </form>
  );
}
