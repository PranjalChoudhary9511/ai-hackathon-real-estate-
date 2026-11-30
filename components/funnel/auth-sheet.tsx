"use client";

import { BadgeCheck, CalendarCheck2, Heart, Home, Lock, MessageCircle, BellRing, PhoneOff, Shield, Store, Sparkles } from "lucide-react";
import { useActionState } from "react";
import { demoLoginAction, loginAction, signupAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input, Modal } from "@/components/ui/primitives";
import { useFunnel, type AuthReason } from "@/lib/stores/funnel";
import { cn } from "@/lib/utils";

const COPY: Record<AuthReason, { icon: typeof Heart; title: string; body: (n: number) => string; cta: string }> = {
  save: { icon: Heart, title: "Keep this home on your shortlist", body: () => "It's saved on this device. A free account keeps it everywhere — phone, laptop, and when you share with family.", cta: "Save my shortlist" },
  shortlist: {
    icon: Heart,
    title: "Don't lose your shortlist",
    body: (n) => `You've saved ${n} home${n === 1 ? "" : "s"} on this device. Create a free account to keep ${n === 1 ? "it" : "them"} on every device, compare side by side and book visits in one tap.`,
    cta: "Keep my shortlist",
  },
  visit: { icon: CalendarCheck2, title: "One step to book your visit", body: () => "Owners only see requests from real people. Your slot stays selected while you sign up — it takes about 20 seconds.", cta: "Continue to booking" },
  message: { icon: MessageCircle, title: "Chat with the owner directly", body: () => "No brokers in between. Your phone number stays hidden until you both choose to share it.", cta: "Start chatting" },
  alert: { icon: BellRing, title: "Save this search", body: () => "New verified homes that match show up in your dashboard the day they go live.", cta: "Save my search" },
  header: { icon: Sparkles, title: "Welcome to Basera", body: () => "Save homes, book free visits and chat with verified owners — no brokers, no spam calls.", cta: "Create free account" },
};

const PERKS = [
  { icon: BadgeCheck, label: "Free, always" },
  { icon: PhoneOff, label: "No broker calls" },
  { icon: Lock, label: "Number stays private" },
];

export function AuthSheet() {
  const { auth, closeAuth, guestSaved } = useFunnel();
  const setMode = (mode: "login" | "signup") => useFunnel.setState({ auth: { ...auth, mode } });
  const copy = COPY[auth.reason];
  const Icon = copy.icon;
  // Return to exactly where they were. Only rendered after a click, so window is available.
  const next = typeof window === "undefined" ? "/" : window.location.pathname + window.location.search;

  return (
    <Modal open={auth.open} onClose={closeAuth} className="sm:max-w-[440px]" title={auth.mode === "login" ? "Log in" : "Create your free account"}>
      <div className="px-5 pb-6 pt-5 sm:px-6">
        <div className="flex gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-terra-50">
            <Icon className="h-5 w-5 text-terra" />
          </span>
          <div>
            <p className="text-lg font-semibold leading-snug">{auth.mode === "login" && auth.reason === "header" ? "Welcome back" : copy.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{copy.body(guestSaved.length)}</p>
          </div>
        </div>

        {guestSaved.length > 0 && (auth.reason === "save" || auth.reason === "shortlist") && (
          <div className="mt-4 flex -space-x-2">
            {guestSaved.slice(0, 5).map((g) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={g.id} src={g.photo.replace("w=1600", "w=200")} alt={g.title} className="h-11 w-11 rounded-full border-2 border-white object-cover" />
            ))}
            {guestSaved.length > 5 && <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-white bg-sand text-xs font-semibold">+{guestSaved.length - 5}</span>}
          </div>
        )}

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-ink-2">
          {PERKS.map((p) => (
            <li key={p.label} className="flex items-center gap-1.5">
              <p.icon className="h-3.5 w-3.5 text-cubbon" /> {p.label}
            </li>
          ))}
        </ul>

        {auth.mode === "signup" ? <SignupForm next={next} cta={copy.cta} /> : <LoginForm next={next} />}

        <p className="mt-4 text-center text-sm text-muted">
          {auth.mode === "signup" ? "Already have an account? " : "New to Basera? "}
          <button type="button" onClick={() => setMode(auth.mode === "signup" ? "login" : "signup")} className="font-semibold text-ink underline-offset-4 hover:underline">
            {auth.mode === "signup" ? "Log in" : "Create a free account"}
          </button>
        </p>

        <DemoAccounts next={next} />

        <button type="button" onClick={closeAuth} className="mx-auto mt-3 block text-sm text-muted hover:text-ink">
          {auth.reason === "save" || auth.reason === "shortlist" ? "Keep browsing — your saves stay on this device" : "Not now"}
        </button>
      </div>
    </Modal>
  );
}

function SignupForm({ next, cta }: { next: string; cta: string }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="role" value="seeker" />
      {state?.error && <p className="rounded-[10px] bg-danger-50 px-3.5 py-2.5 text-sm text-danger">{state.error}</p>}
      <Field label="Your name">
        <Input name="name" required autoComplete="name" placeholder="First name is fine" autoFocus />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </Field>
      <Field label="Password" hint="At least 8 characters.">
        <Input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="••••••••" />
      </Field>
      <Button className="w-full" size="lg" variant="accent" disabled={pending}>
        {pending ? "Creating your account…" : cta}
      </Button>
      <p className="text-center text-[11px] leading-relaxed text-muted">We never sell your data or share your number. One email when it matters, unsubscribe anytime.</p>
    </form>
  );
}

function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="next" value={next} />
      {state?.error && <p className="rounded-[10px] bg-danger-50 px-3.5 py-2.5 text-sm text-danger">{state.error}</p>}
      <Field label="Email">
        <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" autoFocus />
      </Field>
      <Field label="Password">
        <Input name="password" type="password" required autoComplete="current-password" placeholder="••••••••" />
      </Field>
      <Button className="w-full" size="lg" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}

function DemoAccounts({ next }: { next: string }) {
  return (
    <div className="mt-5 rounded-[12px] border border-dashed border-line p-3">
      <p className="text-center text-[11px] font-semibold uppercase tracking-wide text-muted">Hackathon demo · one-click</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {[
          { who: "seeker", label: "Seeker", icon: Home },
          { who: "seller", label: "Owner", icon: Store },
          { who: "admin", label: "Desk", icon: Shield },
        ].map((d) => (
          <form key={d.who} action={demoLoginAction}>
            <input type="hidden" name="who" value={d.who} />
            <input type="hidden" name="next" value={next} />
            <button className={cn("flex w-full items-center justify-center gap-1.5 rounded-[8px] px-2 py-1.5 text-xs font-medium text-ink-2 hover:bg-sand")}>
              <d.icon className="h-3.5 w-3.5" /> {d.label}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
