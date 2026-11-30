"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Building2, Home, KeyRound, MapPin, Search, Users, BedDouble } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { LOCALITIES } from "@/data/localities";
import { cn } from "@/lib/utils";
import { SplitWords } from "./motion";

type Mode = "rent" | "buy" | "workspace" | "coliving" | "flatmates";

const MODES: { id: Mode; label: string; icon: typeof Home }[] = [
  { id: "rent", label: "Rent", icon: KeyRound },
  { id: "buy", label: "Buy", icon: Home },
  { id: "workspace", label: "Office & Coworking", icon: Building2 },
  { id: "coliving", label: "Co-living", icon: BedDouble },
  { id: "flatmates", label: "Flatmates", icon: Users },
];

const BUDGETS: Record<Mode, { label: string; value: string }[]> = {
  rent: [
    { label: "Any budget", value: "" },
    { label: "Under ₹20k", value: "20000" },
    { label: "Under ₹35k", value: "35000" },
    { label: "Under ₹50k", value: "50000" },
    { label: "Under ₹80k", value: "80000" },
  ],
  buy: [
    { label: "Any budget", value: "" },
    { label: "Under ₹75 L", value: "7500000" },
    { label: "Under ₹1.5 Cr", value: "15000000" },
    { label: "Under ₹3 Cr", value: "30000000" },
  ],
  workspace: [
    { label: "Any budget", value: "" },
    { label: "Under ₹10k / seat", value: "10000" },
    { label: "Under ₹2 L / mo", value: "200000" },
    { label: "Under ₹10 L / mo", value: "1000000" },
  ],
  coliving: [
    { label: "Any budget", value: "" },
    { label: "Under ₹12k", value: "12000" },
    { label: "Under ₹18k", value: "18000" },
    { label: "Under ₹25k", value: "25000" },
  ],
  flatmates: [],
};

const TYPES: Record<Mode, { label: string; key: string; value: string }[]> = {
  rent: [
    { label: "Any size", key: "", value: "" },
    { label: "1 BHK", key: "bhk", value: "1" },
    { label: "2 BHK", key: "bhk", value: "2" },
    { label: "3 BHK", key: "bhk", value: "3" },
    { label: "4+ BHK", key: "bhk", value: "4" },
  ],
  buy: [
    { label: "Any type", key: "", value: "" },
    { label: "Apartment", key: "category", value: "apartment" },
    { label: "Villa", key: "category", value: "villa" },
    { label: "Independent house", key: "category", value: "independent_house" },
    { label: "1 BHK", key: "bhk", value: "1" },
    { label: "2 BHK", key: "bhk", value: "2" },
    { label: "3 BHK", key: "bhk", value: "3" },
    { label: "4+ BHK", key: "bhk", value: "4" },
  ],
  workspace: [
    { label: "Any workspace", key: "", value: "" },
    { label: "Coworking desks", key: "category", value: "coworking" },
    { label: "Office floor", key: "category", value: "office" },
    { label: "Retail", key: "category", value: "retail" },
  ],
  coliving: [
    { label: "PG or co-living", key: "", value: "" },
    { label: "PG", key: "category", value: "pg" },
    { label: "Co-living", key: "category", value: "coliving" },
  ],
  flatmates: [],
};

const CHIPS = [
  ["Koramangala", "koramangala"],
  ["Indiranagar", "indiranagar"],
  ["HSR Layout", "hsr-layout"],
  ["Whitefield", "whitefield"],
  ["Bellandur", "bellandur"],
] as const;

export function Hero({ image }: { image: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["0%", "18%"]);
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, reduce ? 1 : 0.2]);

  return (
    <section ref={ref} className="relative isolate flex min-h-[92vh] items-end overflow-hidden bg-night text-white">
      <motion.div className="absolute inset-0 -z-10" style={{ y: imgY }}>
        <motion.img
          src={image}
          alt="A sunlit Bangalore living room"
          className="h-full w-full object-cover"
          initial={{ scale: reduce ? 1 : 1.18 }}
          animate={{ scale: reduce ? 1 : 1.04 }}
          transition={{ duration: 14, ease: "linear" }}
        />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/70 via-ink/30 to-ink/85" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom_left,rgba(14,14,16,0.6),transparent_60%)]" />

      <motion.div style={{ opacity: fade }} className="container-x w-full pb-14 pt-32 md:pb-20">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="eyebrow !text-white/70">
          Bangalore · Homes · Offices · Flatmates
        </motion.p>
        <SplitWords as="h1" inView={false} delay={0.2} text="Every home, *fully* *seen.*" className="mt-4 max-w-4xl text-[56px] leading-[0.98] sm:text-[76px] md:text-[104px]" />
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.75, ease: [0.2, 0, 0, 1] }} className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80 md:text-lg">
          Walk through every room in 360°, see 120+ verified facts — water, power cuts, house rules — and book a visit with the owner directly. Zero brokers.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: reduce ? 0 : 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.95, ease: [0.2, 0, 0, 1] }}>
          <SearchPanel />
        </motion.div>
      </motion.div>
    </section>
  );
}

function SearchPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("rent");
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState<{ slug: string; name: string } | null>(null);
  const [focus, setFocus] = useState(false);
  const [budget, setBudget] = useState("");
  const [type, setType] = useState(0);

  const suggestions = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return LOCALITIES.slice(0, 6);
    return LOCALITIES.filter((l) => l.name.toLowerCase().includes(s)).slice(0, 6);
  }, [q]);

  const submit = (slug?: string) => {
    if (mode === "flatmates") return router.push("/flatmates");
    const p = new URLSearchParams({ mode });
    const typed = q.trim().toLowerCase();
    // Typed "kora" and hit Search without picking? Use the best suggestion rather than all of Bangalore.
    const l = slug ?? loc?.slug ?? (typed ? (suggestions.find((x) => x.name.toLowerCase() === typed) ?? suggestions[0])?.slug : undefined);
    if (l) p.set("loc", l);
    else if (typed) p.set("q", q.trim());
    if (budget) p.set("max", budget);
    const t = TYPES[mode][type];
    if (t?.key) p.set(t.key, t.value);
    router.push(`/search?${p.toString()}`);
  };

  return (
    <div className="mt-8 max-w-4xl">
      <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => {
              setMode(m.id);
              setBudget("");
              setType(0);
            }}
            className={cn("relative flex shrink-0 items-center gap-1.5 rounded-t-[12px] px-4 py-2.5 text-sm font-semibold transition-colors", mode === m.id ? "text-ink" : "text-white/80 hover:text-white")}
          >
            {mode === m.id && <motion.span layoutId="hero-mode" className="absolute inset-0 rounded-t-[12px] bg-white" transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }} />}
            <m.icon className="relative h-4 w-4" />
            <span className="relative">{m.label}</span>
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="rounded-b-[16px] rounded-tr-[16px] bg-white p-2 text-ink shadow-[var(--shadow-pop)] sm:rounded-[16px] sm:rounded-tl-none"
      >
        <AnimatePresence mode="wait" initial={false}>
          {mode === "flatmates" ? (
            <motion.div key="fm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-start gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[15px] text-ink-2">
                Build your profile once — we only show people who are <span className="font-semibold text-ink">90%+ compatible</span>. Swipe, match, chat.
              </p>
              <button type="submit" className="flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-terra px-6 font-semibold text-white transition hover:bg-terra-600">
                <Users className="h-4 w-4" /> Find flatmates
              </button>
            </motion.div>
          ) : (
            <motion.div key={mode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="grid gap-1 sm:grid-cols-[1.6fr_1fr_1fr_auto]">
              <div className="relative">
                <label className="flex h-14 items-center gap-3 rounded-[10px] px-3 hover:bg-sand">
                  <MapPin className="h-5 w-5 shrink-0 text-terra" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Locality</span>
                    <input
                      value={loc ? loc.name : q}
                      onChange={(e) => {
                        setLoc(null);
                        setQ(e.target.value);
                      }}
                      onFocus={() => setFocus(true)}
                      onBlur={() => setTimeout(() => setFocus(false), 150)}
                      placeholder="Koramangala, Whitefield…"
                      className="w-full bg-transparent text-[15px] font-medium outline-none placeholder:text-muted/60"
                      aria-label="Locality"
                    />
                  </span>
                </label>
                <AnimatePresence>
                  {focus && suggestions.length > 0 && (
                    <motion.ul initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-[12px] border border-line bg-white p-1.5 shadow-[var(--shadow-pop)]">
                      {suggestions.map((l) => (
                        <li key={l.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setLoc({ slug: l.slug, name: l.name });
                              setFocus(false);
                            }}
                            className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-sm hover:bg-sand"
                          >
                            <span className="font-medium">{l.name}</span>
                            <span className="text-xs text-muted">{l.zone}</span>
                          </button>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
              <label className="flex h-14 flex-col justify-center rounded-[10px] px-3 hover:bg-sand">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Budget</span>
                <select value={budget} onChange={(e) => setBudget(e.target.value)} className="bg-transparent text-[15px] font-medium outline-none" aria-label="Budget">
                  {BUDGETS[mode].map((b) => (
                    <option key={b.label} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex h-14 flex-col justify-center rounded-[10px] px-3 hover:bg-sand">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Type</span>
                <select value={type} onChange={(e) => setType(Number(e.target.value))} className="bg-transparent text-[15px] font-medium outline-none" aria-label="Type">
                  {TYPES[mode].map((t, i) => (
                    <option key={t.label} value={i}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="flex h-14 items-center justify-center gap-2 rounded-[10px] bg-ink px-7 font-semibold text-white transition hover:bg-ink-2 active:scale-[0.98]">
                <Search className="h-5 w-5" /> Search
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-white/60">Popular:</span>
        {CHIPS.map(([name, slug]) => (
          <button key={slug} onClick={() => submit(slug)} className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm text-white backdrop-blur transition hover:bg-white/20">
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
