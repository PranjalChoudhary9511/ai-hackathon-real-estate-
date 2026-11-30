"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, animate, type PanInfo } from "motion/react";
import { BadgeCheck, Check, ChevronDown, Heart, Home, X } from "lucide-react";
import { ChecklistGlyph, DeedGlyph, FloodGlyph, GeneratorGlyph, MetroGlyph, PowerGlyph, RupeeGlyph, WaterGlyph } from "@/components/icons/glyphs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CountUp } from "@/components/ui/reveal";
import { PORTRAIT } from "@/lib/seed/media";
import { cn } from "@/lib/utils";

const EASE = [0.2, 0, 0, 1] as const;

/* ───────────── Section 7: honest metrics ───────────── */
const METRICS = [
  { glyph: <WaterGlyph level={22 / 24} />, label: "Water", value: "Cauvery + borewell", sub: "22 hrs supply · ₹0 tankers", tone: "good" },
  { glyph: <PowerGlyph cells={3} />, label: "Power cuts", value: "2 / month", sub: "avg 25 min · BESCOM feeder logged", tone: "good" },
  { glyph: <GeneratorGlyph />, label: "Backup", value: "Full DG", sub: "100% of flat, not just lifts", tone: "good" },
  { glyph: <FloodGlyph risk="medium" />, label: "Flood risk", value: "Medium", sub: "waterlogged once in 3 yrs", tone: "warn" },
  { glyph: <MetroGlyph line="Yellow" />, label: "Metro walk", value: "8 min", sub: "HSR Layout · Yellow Line", tone: "good" },
  { glyph: <RupeeGlyph />, label: "Deposit", value: "3 months", sub: "Karnataka Rent Act cap: 3", tone: "good" },
  { glyph: <ChecklistGlyph />, label: "House rules", value: "Bachelors ✓ Pets ✓", sub: "Non-veg ✓ · no gate curfew", tone: "good" },
  { glyph: <DeedGlyph />, label: "Legal", value: "A-Khata · OC ✓", sub: "K-RERA registered", tone: "good" },
] as const;

export function HonestMetrics() {
  const [view, setView] = useState<"basera" | "others">("basera");
  return (
    <div>
      <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
        {(["basera", "others"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} className={cn("relative rounded-full px-4 py-2 text-sm font-semibold transition-colors", view === v ? "text-white" : "text-ink-2")}>
            {view === v && <motion.span layoutId="metric-view" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.25, ease: EASE }} />}
            <span className="relative">{v === "basera" ? "On Every Space" : "On other portals"}</span>
          </button>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {METRICS.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
            className="glyph-host group relative min-h-[150px] overflow-hidden rounded-[16px] border border-line bg-white p-4 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)] md:p-5"
          >
            <div className="flex items-center justify-between">
              <span className={cn("grid h-14 w-14 place-items-center rounded-[14px] bg-sand transition-[filter,opacity] duration-300", view === "others" && "opacity-40 grayscale")}>
                {m.glyph}
              </span>
              <AnimatePresence mode="wait">
                {view === "basera" ? (
                  <motion.span key="v" initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ duration: 0.3, delay: 0.1 + i * 0.03 }} className="inline-flex items-center gap-1 rounded-full bg-cubbon-50 px-2 py-0.5 text-[11px] font-bold text-cubbon">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </motion.span>
                ) : (
                  <motion.span key="u" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-muted">
                    Unknown
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <p className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-muted">{m.label}</p>
            <AnimatePresence mode="wait">
              {view === "basera" ? (
                <motion.div key="b" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <p className={cn("mt-1 text-[17px] font-semibold leading-tight md:text-lg", m.tone === "warn" && "text-[#9a6a00]")}>{m.value}</p>
                  <p className="mt-1 text-[13px] leading-snug text-muted">{m.sub}</p>
                </motion.div>
              ) : (
                <motion.div key="o" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <p className="mt-1 text-lg font-semibold text-line">— — —</p>
                  <p className="mt-1 text-[13px] text-muted/70">“Contact broker for details”</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Section 8: flatmate swipe teaser ───────────── */
const PEOPLE = [
  { name: "Ananya, 26", role: "Product designer · Swiggy", img: PORTRAIT("woman", 44), score: 96, why: ["Both early risers", "Veg kitchen ok", "Loves board games"] },
  { name: "Karthik, 27", role: "Backend engineer · Razorpay", img: PORTRAIT("man", 52), score: 93, why: ["Tidy · 4/5", "Hybrid WFH", "Kannada + Hindi"] },
  { name: "Sara, 24", role: "Masters · IISc", img: PORTRAIT("woman", 68), score: 91, why: ["Quiet evenings", "No smoking", "Budget overlaps"] },
  { name: "Rohan, 29", role: "Founder · stealth", img: PORTRAIT("man", 12), score: 90, why: ["Gym 6:30 am", "Pet lover", "HSR / Koramangala"] },
];

export function FlatmateDeck() {
  const [order, setOrder] = useState(PEOPLE.map((_, i) => i));
  const [last, setLast] = useState<"like" | "pass" | null>(null);
  const next = (dir: "like" | "pass") => {
    setLast(dir);
    setOrder((o) => [...o.slice(1), o[0]!]);
  };
  return (
    <div className="relative mx-auto h-[460px] w-full max-w-[340px] md:h-[500px]">
      {order
        .slice(0, 3)
        .reverse()
        .map((idx) => {
          const depth = order.indexOf(idx);
          return <SwipeCard key={idx} person={PEOPLE[idx]!} depth={depth} onSwipe={next} />;
        })}
      <div className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 translate-y-full items-center gap-4 pt-4">
        <button onClick={() => next("pass")} aria-label="Pass" className="grid h-14 w-14 place-items-center rounded-full border border-line bg-white shadow-[var(--shadow-hover)] transition hover:scale-105">
          <X className="h-6 w-6 text-ink-2" />
        </button>
        <button onClick={() => next("like")} aria-label="Like" className="grid h-14 w-14 place-items-center rounded-full bg-terra text-white shadow-[var(--shadow-hover)] transition hover:scale-105">
          <Heart className="h-6 w-6 fill-white" />
        </button>
      </div>
      <AnimatePresence>
        {last === "like" && (
          <motion.p key={order[0]} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-9 left-0 right-0 text-center text-sm font-semibold text-terra">
            Liked — if they like you back, it&apos;s a match ✨
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function SwipeCard({ person, depth, onSwipe }: { person: (typeof PEOPLE)[number]; depth: number; onSwipe: (d: "like" | "pass") => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOpacity = useTransform(x, [30, 120], [0, 1]);
  const passOpacity = useTransform(x, [-120, -30], [1, 0]);
  const top = depth === 0;
  const end = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 600) {
      const dir = info.offset.x > 0 ? "like" : "pass";
      animate(x, dir === "like" ? 520 : -520, { duration: 0.3, ease: EASE }).then(() => {
        onSwipe(dir);
        x.set(0);
      });
    } else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
  };
  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-pan-y overflow-hidden rounded-[22px] bg-ink shadow-[var(--shadow-pop)] active:cursor-grabbing"
      style={{ x: top ? x : 0, rotate: top ? rotate : 0, zIndex: 10 - depth }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      transition={{ duration: 0.35, ease: EASE }}
      drag={top ? "x" : false}
      dragSnapToOrigin={false}
      onDragEnd={end}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={person.img} alt="" draggable={false} className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
      <div className="absolute right-4 top-4 rounded-full bg-white px-3 py-1.5 text-sm font-bold text-ink">
        <span className="text-terra">{person.score}%</span> match
      </div>
      {top && (
        <>
          <motion.span style={{ opacity: likeOpacity }} className="absolute left-5 top-6 -rotate-12 rounded-lg border-2 border-cubbon px-3 py-1 text-xl font-bold text-cubbon">
            LIKE
          </motion.span>
          <motion.span style={{ opacity: passOpacity }} className="absolute right-5 top-16 rotate-12 rounded-lg border-2 border-white px-3 py-1 text-xl font-bold text-white">
            PASS
          </motion.span>
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        <p className="text-2xl font-semibold">{person.name}</p>
        <p className="text-sm text-white/75">{person.role}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {person.why.map((w) => (
            <span key={w} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium backdrop-blur">
              <Check className="h-3 w-3 text-[#7fd1a8]" /> {w}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ───────────── Section 10: family mode ───────────── */
const FAMILY = [
  { name: "You", need: "Commute to Manyata", color: "#c2562f", img: PORTRAIT("man", 32), fit: 92 },
  { name: "Priya", need: "Commute to Koramangala", color: "#3b6fd8", img: PORTRAIT("woman", 65), fit: 88 },
  { name: "Aai", need: "Lift · hospital < 2 km", color: "#2e6b52", img: PORTRAIT("woman", 79), fit: 95 },
  { name: "Kabir, 8", need: "School < 1 km · park", color: "#e8a317", img: PORTRAIT("man", 91), fit: 90 },
];

export function FamilyMerge() {
  const reduce = useReducedMotion();
  const [toggled, setMerged] = useState(false);
  const merged = reduce ? true : toggled;
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setMerged((m) => !m), 3200);
    return () => clearInterval(t);
  }, [reduce]);
  const avg = Math.round(FAMILY.reduce((s, f) => s + f.fit, 0) / FAMILY.length);
  return (
    <div className="relative mx-auto flex h-[380px] w-full max-w-[460px] items-center justify-center rounded-[24px] bg-white ring-1 ring-line">
      {FAMILY.map((f, i) => {
        const angle = (i / FAMILY.length) * Math.PI * 2 - Math.PI / 2;
        const r = 130;
        return (
          <motion.div
            key={f.name}
            className="absolute flex flex-col items-center"
            animate={merged ? { x: Math.cos(angle) * 34, y: Math.sin(angle) * 34 - 40, scale: 0.7 } : { x: Math.cos(angle) * r, y: Math.sin(angle) * r * 0.82, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={f.img} alt="" className="h-14 w-14 rounded-full object-cover ring-4" style={{ ["--tw-ring-color" as string]: f.color }} />
            <motion.div animate={{ opacity: merged ? 0 : 1 }} className="mt-1.5 w-28 text-center">
              <p className="text-sm font-semibold">{f.name}</p>
              <p className="text-[11px] leading-tight text-muted">{f.need}</p>
            </motion.div>
          </motion.div>
        );
      })}
      <AnimatePresence>
        {merged && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.5, delay: 0.35 }} className="absolute bottom-10 text-center">
            <p className="display text-6xl text-ink">
              <CountUp to={avg} suffix="%" duration={0.9} />
            </p>
            <p className="mt-1 text-sm font-semibold text-muted">Family fit · 3 BHK, Hebbal</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-terra-50 px-3 py-1 text-xs font-semibold text-terra-600">
        <Home className="h-3.5 w-3.5" /> + Add member
      </div>
    </div>
  );
}

/* ───────────── FAQ ───────────── */
export function Faq({ items, dark }: { items: { q: string; a: string }[]; dark?: boolean }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className={cn("divide-y border-y", dark ? "divide-white/10 border-white/10" : "divide-line border-line")}>
      {items.map((it, i) => (
        <div key={it.q}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center justify-between gap-6 py-5 text-left">
            <span className="text-[17px] font-semibold md:text-lg">{it.q}</span>
            <motion.span animate={{ rotate: open === i ? 180 : 0 }} transition={{ duration: 0.25 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand">
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="overflow-hidden">
                <p className={cn("max-w-3xl pb-6 text-[15px] leading-relaxed", dark ? "text-white/70" : "text-muted")}>{it.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

/* ───────────── DLF-style crossfade sequence ───────────── */
export function CrossfadeImages({ images, className, interval = 4500 }: { images: string[]; className?: string; interval?: number }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images.length, interval, reduce]);
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <AnimatePresence initial={false}>
        <motion.img
          key={images[i]}
          src={images[i]}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.6 }, scale: { duration: interval / 1000 + 1.6, ease: "linear" } }}
        />
      </AnimatePresence>
    </div>
  );
}

/* ───────────── Featured carousel tabs ───────────── */
export function FeaturedTabs({ tabs, children }: { tabs: { id: string; label: string; href: string }[]; children: React.ReactNode[] }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {tabs.map((t, i) => (
            <button key={t.id} onClick={() => setActive(i)} className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors", i === active ? "text-white" : "text-ink-2 hover:text-ink")}>
              {i === active && <motion.span layoutId="featured-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ duration: 0.25, ease: EASE }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <Link href={tabs[active]!.href} className="group/arrow hidden items-center gap-1.5 text-[15px] font-semibold sm:inline-flex">
          <span className="border-b border-ink/30 pb-0.5 group-hover/arrow:border-ink">See all</span>
          <span className="transition-transform group-hover/arrow:translate-x-1">→</span>
        </Link>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={active} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: EASE }} className="mt-8">
          {children[active]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
