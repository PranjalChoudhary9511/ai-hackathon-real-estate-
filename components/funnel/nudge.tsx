"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BellRing, CheckCircle2, IndianRupee, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { captureLeadAction, saveSearchAction } from "@/app/actions/funnel";
import { Button, buttonVariants } from "@/components/ui/button";
import { Chip, Input, Select } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import { useMounted } from "@/lib/hooks";
import { useFunnel, type NudgeId } from "@/lib/stores/funnel";
import { cn, formatINR } from "@/lib/utils";

/** Pages where we never interrupt: people are mid-task there. */
const QUIET = ["/login", "/onboarding", "/dashboard", "/admin", "/seller", "/sell/new", "/sell/verify", "/messages", "/compare"];
const MODE_LABEL: Record<string, string> = { rent: "homes to rent", buy: "homes to buy", workspace: "workspaces", coliving: "co-living & PGs" };

/**
 * One slide-in card (never a blocking overlay) that offers something useful to people
 * who aren't ready to act yet: alerts for seekers, an instant rent estimate for owners.
 * Triggered by exit intent on desktop or by real engagement; capped to once per session
 * and a multi-day cooldown after "Not now".
 */
export function Nudge() {
  const pathname = usePathname();
  const sp = useSearchParams();
  const mounted = useMounted();
  const { authed, recent, viewsThisSession, claimNudge, markConverted } = useFunnel();
  const [open, setOpen] = useState<NudgeId | null>(null);

  const variant: NudgeId | null = QUIET.some((q) => pathname.startsWith(q))
    ? null
    : pathname === "/sell"
      ? "estimate"
      : pathname === "/search" || pathname.startsWith("/property/") || pathname.startsWith("/localities/") || pathname === "/workspaces"
        ? "alert"
        : null;

  // What the alert would be for — built from the URL or the last home they looked at.
  const alert = useMemo(() => {
    if (pathname === "/search") {
      const params: Record<string, string> = {};
      for (const k of ["mode", "loc", "bhk", "max", "category", "furnishing"]) {
        const v = sp.get(k);
        if (v) params[k] = v;
      }
      const loc = LOCALITIES.find((l) => l.slug === params.loc?.split(",")[0]);
      const bhk = params.bhk ? `${params.bhk.split(",").join("/")} BHK ` : "";
      const what = MODE_LABEL[params.mode ?? "rent"] ?? "homes";
      return { params, label: `${bhk}${what}${loc ? ` in ${loc.name}` : " in Bangalore"}` };
    }
    if (pathname.startsWith("/localities/")) {
      const slug = pathname.split("/")[2]!;
      const loc = LOCALITIES.find((l) => l.slug === slug);
      return { params: { mode: "rent", loc: slug }, label: `homes in ${loc?.name ?? "this area"}` };
    }
    if (pathname === "/workspaces") return { params: { mode: "workspace" }, label: "workspaces in Bangalore" };
    const last = recent[0];
    const mode = last?.intent === "sale" ? "buy" : ["office", "coworking", "retail"].includes(last?.category ?? "") ? "workspace" : ["pg", "coliving"].includes(last?.category ?? "") ? "coliving" : "rent";
    const params: Record<string, string> = { mode };
    if (last?.locality) params.loc = last.locality.slug;
    if (last?.bhk && mode !== "workspace") params.bhk = String(last.bhk);
    return { params, label: `${params.bhk ? `${params.bhk} BHK ` : ""}${MODE_LABEL[mode]}${last?.locality ? ` in ${last.locality.name}` : ""}` };
  }, [pathname, sp, recent]);

  // Triggers: desktop exit intent (after they've had time to look around), or engagement.
  useEffect(() => {
    if (!mounted || !variant) return;
    if (variant === "alert" && authed && pathname !== "/search") return; // signed-in users save searches from the search page only
    const cooldown = variant === "estimate" ? 5 : 4;
    const arm = Date.now();
    const fire = () => {
      if (claimNudge(variant, cooldown)) setOpen(variant);
    };
    const onLeave = (e: MouseEvent) => {
      if (e.clientY <= 0 && !e.relatedTarget && Date.now() - arm > 12000) fire();
    };
    document.addEventListener("mouseout", onLeave);
    // Engagement: someone comparing several homes, or an owner reading the sell page for a while.
    const engagedAfter = variant === "estimate" ? 40000 : pathname === "/search" ? 45000 : viewsThisSession >= 3 ? 20000 : null;
    const t = engagedAfter ? window.setTimeout(fire, engagedAfter) : undefined;
    return () => {
      document.removeEventListener("mouseout", onLeave);
      window.clearTimeout(t);
    };
  }, [mounted, variant, pathname, authed, viewsThisSession, claimNudge]);

  // Leaving the page closes it quietly; no re-show this session.
  const [openOn, setOpenOn] = useState(pathname);
  if (openOn !== pathname) {
    setOpenOn(pathname);
    if (open) setOpen(null);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          role="dialog"
          aria-label={open === "estimate" ? "Free rent estimate" : "Get new-listing alerts"}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
          className="fixed inset-x-3 bottom-3 z-[70] rounded-[18px] border border-line bg-white p-5 shadow-[var(--shadow-pop)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
        >
          <button onClick={() => setOpen(null)} aria-label="Close" className="absolute right-3 top-3 rounded-full p-1.5 text-muted hover:bg-sand hover:text-ink">
            <X className="h-4 w-4" />
          </button>
          {open === "alert" ? (
            <AlertBody label={alert.label} params={alert.params} authed={authed} onDone={() => markConverted("alert")} onClose={() => setOpen(null)} />
          ) : (
            <EstimateBody onDone={() => markConverted("estimate")} onClose={() => setOpen(null)} />
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function AlertBody({ label, params, authed, onDone, onClose }: { label: string; params: Record<string, string>; authed: boolean; onDone: () => void; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [freq, setFreq] = useState<"instant" | "daily">("instant");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const pathname = usePathname();

  if (done)
    return (
      <div className="pr-6">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 text-cubbon" /> {authed ? "Alert is on" : "Check your inbox"}</p>
        <p className="mt-1.5 text-sm text-muted">{authed ? `Saved to your dashboard. We'll email you the day a new home matching ${label} goes live.` : `We sent ${email} a link to switch on your alert, plus what matches right now. Nothing else until you tap it.`}</p>
        <Button size="sm" variant="outline" className="mt-4" onClick={onClose}>Keep browsing</Button>
      </div>
    );

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setErr(null);
    start(async () => {
      const r = authed
        ? await saveSearchAction({ name: label.charAt(0).toUpperCase() + label.slice(1), params })
        : await captureLeadAction({ email, kind: "search_alert", params: { ...params, freq, label }, source: pathname });
      if (r.error) return setErr(r.error);
      if ("needsLogin" in r && r.needsLogin) return useFunnel.getState().openAuth("alert");
      onDone();
      setDone(true);
    });
  };

  return (
    <form onSubmit={submit} className="pr-6">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-terra-50"><BellRing className="h-5 w-5 text-terra" /></span>
      <p className="mt-3 text-lg font-semibold leading-snug">Get first look at new {label}</p>
      <p className="mt-1 text-sm text-muted">Owners re-confirm every 14 days, so new verified homes keep appearing. We&apos;ll tell you the day a match goes live.</p>
      {authed ? (
        <Button className="mt-4 w-full" variant="accent" disabled={pending}>{pending ? "Saving…" : "Save search & alert me"}</Button>
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            <Chip active={freq === "instant"} onClick={() => setFreq("instant")}>As they go live</Chip>
            <Chip active={freq === "daily"} onClick={() => setFreq("daily")}>Daily digest</Chip>
          </div>
          <div className="mt-3 flex gap-2">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" aria-label="Email" className="flex-1" />
            <Button variant="accent" disabled={pending}>{pending ? "…" : "Alert me"}</Button>
          </div>
          {err && <p className="mt-2 text-xs text-danger">{err}</p>}
          <p className="mt-2 text-[11px] text-muted">No spam, no calls. Unsubscribe in one click.</p>
        </>
      )}
      <div className="mt-3 flex items-center justify-between text-sm">
        <button type="button" onClick={onClose} className="text-muted hover:text-ink">Not now</button>
        {!authed && (
          <button type="button" onClick={() => { onClose(); useFunnel.getState().openAuth("alert"); }} className="font-medium text-ink underline-offset-4 hover:underline">
            Or save it to an account
          </button>
        )}
      </div>
    </form>
  );
}

function EstimateBody({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [loc, setLoc] = useState("");
  const [bhk, setBhk] = useState(2);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pathname = usePathname();
  const locality = LOCALITIES.find((l) => l.slug === loc);
  // Same fair-rent model the listing page uses, shown as a range so it isn't over-precise.
  const mid = locality ? locality.avg_rent_2bhk * (0.55 + bhk * 0.24) : 0;
  const lo = Math.round((mid * 0.9) / 500) * 500;
  const hi = Math.round((mid * 1.1) / 500) * 500;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    start(async () => {
      const r = await captureLeadAction({ email, kind: "owner_estimate", params: { loc, bhk: String(bhk), lo: String(lo), hi: String(hi) }, source: pathname });
      if (r.error) return setErr(r.error);
      onDone();
      setSent(true);
    });
  };

  return (
    <div className="pr-6">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-cubbon-50"><IndianRupee className="h-5 w-5 text-cubbon" /></span>
      <p className="mt-3 text-lg font-semibold leading-snug">Not ready to list? See what your home could rent for.</p>
      <p className="mt-1 text-sm text-muted">Free and instant — no sign-up needed.</p>
      <div className="mt-4 flex gap-2">
        <Select value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Locality" className="flex-1">
          <option value="">Choose locality</option>
          {[...LOCALITIES].sort((a, b) => a.name.localeCompare(b.name)).map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
        </Select>
      </div>
      <div className="mt-2 flex gap-1.5">
        {[1, 2, 3, 4].map((b) => <Chip key={b} active={bhk === b} onClick={() => setBhk(b)}>{b}{b === 4 ? "+" : ""} BHK</Chip>)}
      </div>
      <AnimatePresence>
        {locality && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
            <div className="mt-4 rounded-[12px] bg-sand p-4">
              <p className="text-xs text-muted">Typical rent · {bhk} BHK in {locality.name}</p>
              <p className="mt-0.5 text-2xl font-semibold num">{formatINR(lo)} – {formatINR(hi)}<span className="text-sm font-normal text-muted">/mo</span></p>
              <p className="mt-1 text-xs text-muted">Based on Basera&apos;s average for this locality. Floor, furnishing and condition move it within the range.</p>
            </div>
            <Link href="/sell/new" onClick={onClose} className={cn(buttonVariants({ variant: "accent" }), "mt-3 w-full")}>
              List it free in 10 min <ArrowRight className="h-4 w-4" />
            </Link>
            {sent ? (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-cubbon"><CheckCircle2 className="h-4 w-4" /> Got it — we&apos;ll email your estimate and the listing checklist.</p>
            ) : (
              <form onSubmit={send} className="mt-3">
                <p className="text-xs text-muted">Or email me this estimate + a free listing checklist:</p>
                <div className="mt-1.5 flex gap-2">
                  <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email" className="h-10 flex-1" />
                  <Button size="sm" variant="outline" className="h-10" disabled={pending}>{pending ? "…" : "Send"}</Button>
                </div>
                {err && <p className="mt-1.5 text-xs text-danger">{err}</p>}
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" onClick={onClose} className="mt-3 text-sm text-muted hover:text-ink">Not now</button>
    </div>
  );
}
