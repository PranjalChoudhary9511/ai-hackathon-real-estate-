"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, Check, Minus, Sparkles } from "lucide-react";
import { useEffect, useId, useState, type PointerEvent } from "react";
import { toast } from "sonner";
import { ButtonLink } from "@/components/ui/button";
import {
  BROKER_MONTHS,
  COMPARE,
  COMPARE_MONTHS,
  brokerMaths,
  plansFor,
  yearlyPerMonth,
  yearlySaving,
  yearlyTotal,
  type Audience,
  type Billing,
  type Cell,
  type Plan,
  type TierId,
} from "@/lib/pricing";
import { useFunnel } from "@/lib/stores/funnel";
import { cn, formatINR } from "@/lib/utils";
import { TierArt } from "./art";

const EASE = [0.2, 0, 0, 1] as const;

/* ───────────────────────── skins: one material per tier ───────────────────────── */

const SKIN: Record<
  TierId,
  { card: string; art: string; text: string; muted: string; rule: string; check: string; glow: string; price: string }
> = {
  free: {
    card: "bg-[#fbf8f3] text-ink ring-1 ring-line shadow-[0_1px_0_rgba(255,255,255,.9)_inset,0_18px_40px_-24px_rgba(42,33,28,.35)]",
    art: "bg-[#f3ece1]",
    text: "text-ink",
    muted: "text-muted",
    rule: "border-ink/10",
    check: "bg-cubbon-50 text-cubbon",
    glow: "rgba(194,86,47,.10)",
    price: "text-ink",
  },
  plus: {
    card: "pr-grain bg-[linear-gradient(165deg,#e0713f_0%,#c2562f_46%,#8c3819_100%)] text-white ring-1 ring-white/20 shadow-[0_2px_0_rgba(255,255,255,.28)_inset,0_40px_80px_-30px_rgba(194,86,47,.75)]",
    art: "bg-[#7d3216]/55",
    text: "text-white",
    muted: "text-white/75",
    rule: "border-white/20",
    check: "bg-white/20 text-white",
    glow: "rgba(255,255,255,.22)",
    price: "text-white",
  },
  pro: {
    card: "pr-grain bg-[linear-gradient(170deg,#1f242d_0%,#14171c_55%,#0b0d11_100%)] text-white ring-1 ring-[#f6dc9a]/25 shadow-[0_2px_0_rgba(246,220,154,.18)_inset,0_30px_70px_-30px_rgba(10,12,16,.9)]",
    art: "bg-[#0c0f13]",
    text: "text-white",
    muted: "text-white/65",
    rule: "border-white/12",
    check: "bg-[#f6dc9a]/15 text-[#f6dc9a]",
    glow: "rgba(246,220,154,.14)",
    price: "pr-foil",
  },
};

/* ───────────────────────── small pieces ───────────────────────── */

function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; chip?: string }[];
  label: string;
  size?: "md" | "lg";
}) {
  const uid = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cn("relative inline-flex rounded-full bg-white p-1 ring-1 ring-line shadow-[0_8px_24px_-16px_rgba(42,33,28,.4)]", size === "lg" && "p-1.5")}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={cn(
              "relative z-0 inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra focus-visible:ring-offset-2",
              size === "lg" ? "px-5 py-3 text-[15px] md:px-7" : "px-4 py-2 text-sm",
              on ? "text-white" : "text-ink-2 hover:text-ink",
            )}
          >
            {on && <motion.span layoutId={`seg-${uid}`} className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            {o.label}
            {o.chip && <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", on ? "bg-marigold text-ink" : "bg-marigold-50 text-[#8a5a00]")}>{o.chip}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Money({ value, className }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => formatINR(v));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.7, ease: EASE });
    return () => c.stop();
  }, [value, mv]);
  return <motion.span className={cn("num", className)}>{text}</motion.span>;
}

function PlanCTA({ plan }: { plan: Plan }) {
  const authed = useFunnel((s) => s.authed);
  const t = plan.tier;
  const base = "h-13 w-full rounded-[14px] text-base font-semibold";
  if (plan.monthly === 0 && plan.freeHref) {
    return (
      <ButtonLink href={plan.freeHref} variant="outline" size="lg" className={cn(base, "border-ink/20 bg-white")}>
        {plan.cta} <ArrowRight className="h-4 w-4" />
      </ButtonLink>
    );
  }
  const skin =
    t === "plus"
      ? "bg-white text-terra-600 hover:bg-[#fff4ea] shadow-[0_10px_30px_-10px_rgba(0,0,0,.45)]"
      : "bg-[linear-gradient(100deg,#f6dc9a,#e2a92f)] text-ink hover:brightness-105 shadow-[0_10px_30px_-10px_rgba(232,163,23,.55)]";
  return (
    <button
      type="button"
      onClick={() => {
        if (!authed) useFunnel.getState().openAuth("header", { mode: "signup" });
        else toast.info(`${plan.name} checkout isn't switched on yet`, { description: "Online payments are the next thing we're connecting. Nothing has been charged." });
      }}
      className={cn("group/cta inline-flex cursor-pointer items-center justify-center gap-2 transition-[filter,transform,background] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent", base, skin)}
    >
      {plan.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-0.5" />
    </button>
  );
}

/* ───────────────────────── the card ───────────────────────── */

function PlanCard({ plan, billing, index }: { plan: Plan; billing: Billing; index: number }) {
  const s = SKIN[plan.tier];
  const reduce = useReducedMotion();
  const featured = plan.tier === "plus";
  const free = plan.monthly === 0;
  const yearly = billing === "yearly" && !free;
  const shown = yearly ? yearlyPerMonth(plan) : plan.monthly;

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: reduce ? 0 : 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reduce ? 0 : -12, transition: { duration: 0.15 } }}
      transition={{ duration: 0.6, delay: index * 0.09, ease: EASE }}
      onPointerMove={onMove}
      aria-label={`${plan.name} plan`}
      className={cn("group relative flex flex-col overflow-hidden rounded-[30px] p-3 transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(.2,0,0,1)] hover:-translate-y-1.5", s.card, featured && "lg:-translate-y-4 lg:hover:-translate-y-5")}
      style={{ "--mx": "50%", "--my": "0px" } as React.CSSProperties}
    >
      {/* cursor spotlight */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={{ background: `radial-gradient(420px circle at var(--mx) var(--my), ${s.glow}, transparent 62%)` }} />

      {/* artwork */}
      <div className={cn("relative z-10 h-[168px] overflow-hidden rounded-[22px]", s.art)}>
        <TierArt tier={plan.tier} />
        {plan.badge && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-terra-600 shadow-[0_6px_18px_-6px_rgba(0,0,0,.4)]">
            <Sparkles className="h-3 w-3" /> {plan.badge}
          </span>
        )}
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-4 pb-4 pt-6 md:px-5">
        <p className={cn("text-[11px] font-bold uppercase tracking-[0.18em]", s.muted)}>{plan.audience === "seeker" ? "For home seekers" : "For owners"}</p>
        <h3 className="display mt-1.5 text-[44px] leading-none">{plan.name}</h3>
        <p className={cn("display mt-1 text-[22px] italic", s.muted)}>{plan.tagline}</p>

        {/* price */}
        <div className="mt-6 flex items-end gap-2">
          <div className="relative overflow-hidden text-[68px] leading-[1.06]">
            {/* invisible copy gives the box its real width; the animated one sits on top */}
            <span aria-hidden className="display num invisible block leading-[1.06]">
              <span className="mr-0.5 align-top text-[0.42em] leading-[1.7]">₹</span>
              {shown.toLocaleString("en-IN")}
            </span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${plan.id}-${billing}`}
                initial={{ y: reduce ? 0 : "70%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: reduce ? 0 : "-70%", opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className={cn("display num absolute inset-0 block leading-[1.06]", s.price)}
              >
                <span className="mr-0.5 align-top text-[0.42em] leading-[1.7]">₹</span>
                {shown.toLocaleString("en-IN")}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className={cn("pb-2.5 text-[15px] font-medium", s.muted)}>{free ? "forever" : "/ month"}</span>
        </div>
        <p className={cn("mt-1 min-h-[22px] text-[13.5px]", s.muted)}>
          {free ? (
            <>No card. No catch.</>
          ) : yearly ? (
            <>
              Billed {formatINR(yearlyTotal(plan))} a year · <strong className={cn("font-semibold", s.text)}>save {formatINR(yearlySaving(plan))}</strong>
            </>
          ) : (
            <>
              or {formatINR(yearlyTotal(plan))} a year — <strong className={cn("font-semibold", s.text)}>2 months free</strong>
            </>
          )}
        </p>

        <p className={cn("mt-5 text-[15px] leading-relaxed", s.muted)}>{plan.blurb}</p>

        <div className="mt-6">
          <PlanCTA plan={plan} />
        </div>

        {/* features */}
        <div className={cn("mt-7 border-t pt-6", s.rule)}>
          <p className={cn("mb-4 text-[12px] font-bold uppercase tracking-[0.14em]", s.muted)}>{plan.inherits ?? "What's included"}</p>
          <ul className="space-y-3.5">
            {plan.features.map((f, i) => (
              <motion.li
                key={f.text}
                initial={{ opacity: 0, x: reduce ? 0 : -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.25 + index * 0.09 + i * 0.035, ease: EASE }}
                className="flex gap-3"
              >
                <span className={cn("mt-[2px] grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full", s.check)}>
                  <Check className="h-3 w-3" strokeWidth={3.2} />
                </span>
                <span className="text-[15px] leading-snug">
                  {f.text}
                  {f.hint && <span className={cn("mt-0.5 block text-[13px] leading-snug", s.muted)}>{f.hint}</span>}
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </motion.article>
  );
}

/* ───────────────────────── the broker maths ───────────────────────── */

function BrokerMaths({ audience }: { audience: Audience }) {
  const [rent, setRent] = useState(35000);
  const m = brokerMaths(audience, rent);
  const pct = ((rent - 10000) / 90000) * 100;
  const ourWidth = Math.max(2.2, (m.ours / m.brokerFee) * 100);
  const seeker = audience === "seeker";

  return (
    <section aria-labelledby="maths" className="relative isolate overflow-hidden rounded-[32px] bg-night text-white">
      <div aria-hidden className="absolute -right-24 -top-24 -z-10 h-[420px] w-[420px] rounded-full bg-terra/35 blur-[110px]" />
      <div aria-hidden className="absolute -bottom-32 -left-16 -z-10 h-[360px] w-[360px] rounded-full bg-marigold/15 blur-[110px]" />
      <div className="grid gap-10 p-7 md:p-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow !text-white/50">The broker maths</p>
          <h2 id="maths" className="display mt-3 text-[40px] md:text-[56px]">
            One month&apos;s rent, <span className="italic text-marigold">or one coffee a week.</span>
          </h2>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/65">
            {seeker ? "Drag to your budget and see what a typical house hunt costs with a broker versus with us." : "Drag to the rent you expect and see what finding a tenant costs with a broker versus with us."}
          </p>

          <div className="mt-9">
            <div className="flex items-baseline justify-between">
              <label htmlFor="rent" className="text-sm font-semibold text-white/70">
                {seeker ? "Your monthly rent" : "Rent you'll charge"}
              </label>
              <Money value={rent} className="display text-[44px] leading-none" />
            </div>
            <input
              id="rent"
              type="range"
              min={10000}
              max={100000}
              step={1000}
              value={rent}
              onChange={(e) => setRent(Number(e.target.value))}
              className="pr-range mt-5 w-full"
              style={{ ["--pr-fill" as string]: `linear-gradient(90deg, #c2562f ${pct}%, rgba(255,255,255,.16) ${pct}%)` }}
              aria-valuetext={formatINR(rent)}
            />
            <div className="mt-2 flex justify-between text-xs text-white/40">
              <span>₹10,000</span>
              <span>₹1,00,000</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-7">
          <div>
            <div className="mb-2.5 flex items-baseline justify-between text-sm">
              <span className="font-semibold text-white/80">
                A broker <span className="font-normal text-white/45">· up to {BROKER_MONTHS} month&apos;s rent</span>
              </span>
              <Money value={m.brokerFee} className="text-lg font-semibold text-white/90" />
            </div>
            <div className="h-[18px] w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-full rounded-full bg-[repeating-linear-gradient(135deg,#6a3a2a_0_8px,#7d4431_8px_16px)]" />
            </div>
          </div>
          <div>
            <div className="mb-2.5 flex items-baseline justify-between text-sm">
              <span className="font-semibold text-white/80">
                Every Space {m.plus.name} <span className="font-normal text-white/45">· {COMPARE_MONTHS} months</span>
              </span>
              <Money value={m.ours} className="text-lg font-semibold text-marigold" />
            </div>
            <div className="h-[18px] w-full overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#f6dc9a,#e8a317)]" initial={false} animate={{ width: `${ourWidth}%` }} transition={{ duration: 0.6, ease: EASE }} />
            </div>
          </div>

          <div className="rounded-[22px] bg-white/[0.07] p-6 ring-1 ring-white/10 backdrop-blur-sm">
            <p className="text-sm font-semibold text-white/60">You keep</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <Money value={m.saved} className="display pr-foil text-[56px] leading-none md:text-[72px]" />
              <span className="text-[15px] text-white/60">
                — <strong className="font-semibold text-white">{m.pctLess}%</strong> less, and no commission on the deal
              </span>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-white/40">
            Brokers in Bangalore commonly ask for up to a month&apos;s rent; yours may differ. We assume a {COMPARE_MONTHS}-month search on {m.plus.name} ({formatINR(m.plus.monthly)}/month, GST included).
          </p>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── comparison table ───────────────────────── */

function CellView({ v, tier }: { v: Cell; tier: TierId }) {
  if (v === true)
    return (
      <span className={cn("mx-auto grid h-6 w-6 place-items-center rounded-full", tier === "plus" ? "bg-terra text-white" : tier === "pro" ? "bg-ink text-[#f6dc9a]" : "bg-cubbon-50 text-cubbon")}>
        <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
      </span>
    );
  if (v === false) return <Minus className="mx-auto h-4 w-4 text-ink/20" aria-label="Not included" />;
  return <span className="text-[14px] font-semibold text-ink">{v}</span>;
}

function CompareTable({ audience, billing }: { audience: Audience; billing: Billing }) {
  const plans = plansFor(audience);
  const groups = COMPARE[audience];
  const tiers: TierId[] = ["free", "plus", "pro"];
  return (
    <div className="overflow-x-auto rounded-[28px] bg-white ring-1 ring-line [scrollbar-width:thin]">
      <table className="w-full min-w-[680px] border-collapse text-left">
        <caption className="sr-only">Plan comparison</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-20 w-[34%] bg-white p-5 align-bottom">
              <span className="eyebrow">Compare plans</span>
            </th>
            {plans.map((p) => {
              const price = p.monthly === 0 ? "Free" : `${formatINR(billing === "yearly" ? yearlyPerMonth(p) : p.monthly)}/mo`;
              return (
                <th key={p.id} scope="col" className={cn("p-5 text-center align-bottom", p.tier === "plus" && "bg-terra-50")}>
                  <span className="display block text-[28px] leading-none">{p.name}</span>
                  <span className="num mt-1.5 block text-sm font-medium text-muted">{price}</span>
                </th>
              );
            })}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.title}>
            <tr>
              <th colSpan={4} scope="colgroup" className="sticky left-0 border-t border-line bg-sand px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                {g.title}
              </th>
            </tr>
            {g.rows.map((r) => (
              <tr key={r.label} className="group/row border-t border-line/70 transition-colors hover:bg-sand/60">
                <th scope="row" className="sticky left-0 z-10 bg-white p-4 pl-5 text-[15px] font-medium text-ink-2 transition-colors group-hover/row:bg-[#faf8f5]">
                  {r.label}
                  {r.hint && <span className="mt-0.5 block text-[12.5px] font-normal text-muted">{r.hint}</span>}
                </th>
                {tiers.map((t, i) => (
                  <td key={t} className={cn("p-4 text-center", t === "plus" && "bg-terra-50/60")}>
                    <CellView v={r.v[i]!} tier={t} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/* ───────────────────────── the experience ───────────────────────── */

export function PricingExperience() {
  const [audience, setAudience] = useState<Audience>("seeker");
  const [billing, setBilling] = useState<Billing>("monthly");
  const plans = plansFor(audience);

  return (
    <>
      <section className="relative -mt-px bg-sand pb-24 md:pb-32" aria-label="Plans">
        <div className="container-x">
          {/* controls */}
          <div className="flex flex-col items-center gap-4 pb-12 md:pb-16">
            <Segmented
              size="lg"
              label="I am"
              value={audience}
              onChange={setAudience}
              options={[
                { id: "seeker", label: "Looking for a space" },
                { id: "owner", label: "Offering a space" },
              ]}
            />
            <Segmented
              label="Billing period"
              value={billing}
              onChange={setBilling}
              options={[
                { id: "monthly", label: "Monthly" },
                { id: "yearly", label: "Yearly", chip: "2 months free" },
              ]}
            />
          </div>

          {/* cards */}
          <div className="grid gap-6 lg:grid-cols-3 lg:gap-7 lg:pt-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={audience} className="contents">
                {plans.map((p, i) => (
                  <PlanCard key={p.id} plan={p} billing={billing} index={i} />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-muted">
            All prices in ₹ and inclusive of 18% GST. Cancel any time and keep your plan until the period you paid for ends. We never take a cut of rent, deposit or sale price.
          </p>
        </div>
      </section>

      <section className="container-x py-20 md:py-28">
        <BrokerMaths audience={audience} />
      </section>

      <section className="container-x pb-24 md:pb-32" aria-labelledby="compare">
        <div className="mb-10 max-w-2xl">
          <p className="eyebrow">Every detail</p>
          <h2 id="compare" className="display mt-3 text-[40px] md:text-[56px]">
            Side by side, <span className="italic">nothing hidden.</span>
          </h2>
        </div>
        <CompareTable audience={audience} billing={billing} />
      </section>
    </>
  );
}
