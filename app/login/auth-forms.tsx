"use client";

import { Home, KeyRound, Shield, Store } from "lucide-react";
import { useActionState, useState } from "react";
import { demoLoginAction, loginAction, signupAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Chip, Field, Input, Tabs } from "@/components/ui/primitives";

export function AuthForms({ next, initialMode, initialRole, error }: { next: string; initialMode: "login" | "signup"; initialRole: "seeker" | "seller"; error?: string }) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [role, setRole] = useState<"seeker" | "seller">(initialRole);
  const [loginState, login, loggingIn] = useActionState(loginAction, undefined);
  const [signupState, signup, signingUp] = useActionState(signupAction, undefined);
  const err = (mode === "login" ? loginState?.error : signupState?.error) ?? error;

  return (
    <div className="w-full max-w-md">
      <h1 className="display text-5xl">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <p className="mt-2 text-muted">{mode === "login" ? "Log in to book visits, chat with owners and match with flatmates." : "Two minutes. No brokers, no spam calls — your number stays private."}</p>

      <Tabs className="mt-8" tabs={[{ id: "login", label: "Log in" }, { id: "signup", label: "Sign up" }]} value={mode} onChange={setMode} />

      {err && <p className="mt-5 rounded-[10px] bg-danger-50 px-4 py-3 text-sm text-danger">{err}</p>}

      {mode === "login" ? (
        <form action={login} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
          </Field>
          <Field label="Password">
            <Input name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
          </Field>
          <Button className="w-full" size="lg" disabled={loggingIn}>
            {loggingIn ? "Logging in…" : "Log in"}
          </Button>
        </form>
      ) : (
        <form action={signup} className="mt-6 space-y-4">
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="role" value={role} />
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink-2">I am here to</p>
            <div className="flex flex-wrap gap-2">
              <Chip active={role === "seeker"} onClick={() => setRole("seeker")}>
                <Home className="h-4 w-4" /> Find a home / space
              </Chip>
              <Chip active={role === "seller"} onClick={() => setRole("seller")}>
                <Store className="h-4 w-4" /> List my property
              </Chip>
            </div>
          </div>
          <Field label="Full name">
            <Input name="name" required autoComplete="name" placeholder="Your name" />
          </Field>
          <Field label="Email">
            <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
          </Field>
          <Field label="Password" hint="At least 8 characters.">
            <Input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="••••••••" />
          </Field>
          <Button className="w-full" size="lg" disabled={signingUp}>
            {signingUp ? "Creating account…" : role === "seller" ? "Continue to verification" : "Create account"}
          </Button>
        </form>
      )}

      <div className="mt-10 rounded-[16px] border border-line bg-sand/60 p-5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-terra" /> Hackathon demo — one-click accounts
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            { who: "seeker", label: "Home seeker", icon: Home },
            { who: "seller", label: "Verified owner", icon: Store },
            { who: "admin", label: "Verification desk", icon: Shield },
          ].map((d) => (
            <form key={d.who} action={demoLoginAction}>
              <input type="hidden" name="who" value={d.who} />
              <input type="hidden" name="next" value={next} />
              <Button variant="outline" size="sm" className="w-full">
                <d.icon className="h-4 w-4" /> {d.label}
              </Button>
            </form>
          ))}
        </div>
      </div>
    </div>
  );
}
