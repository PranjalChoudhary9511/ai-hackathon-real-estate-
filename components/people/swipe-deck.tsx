"use client";

import { AnimatePresence, motion, useMotionValue, useTransform, animate, type PanInfo } from "motion/react";
import { BadgeCheck, Briefcase, Heart, Languages, MapPin, Moon, RotateCcw, Sparkles, Star, Sun, X, AlertTriangle, SlidersHorizontal, Utensils } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { swipeAction, undoSwipeAction } from "@/app/actions/flatmates";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Empty, Modal, Ring, Select, Switch } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import type { Candidate } from "@/lib/data/people";
import { cn, formatINR } from "@/lib/utils";

const SLEEP_LABEL: Record<string, string> = { early: "Early bird", flexible: "Flexible sleeper", late: "Night owl" };
const DIET_LABEL: Record<string, string> = { veg: "Vegetarian", eggetarian: "Eggetarian", nonveg: "Non-veg", jain: "Jain", vegan: "Vegan" };
const OCC: Record<string, string> = { student: "Student", working: "Works", freelancer: "Freelancer", founder: "Founder" };

type MatchState = { conversationId: string; other: { id: string; name: string; avatar: string | null }; score: number } | null;

export function SwipeDeck({ candidates, defaultThreshold, me }: { candidates: Candidate[]; defaultThreshold: number; me: { name: string; avatar: string | null; gender?: string; womenOnly: boolean } }) {
  const [threshold, setThreshold] = useState(defaultThreshold);
  const [loc, setLoc] = useState("");
  const [womenOnly, setWomenOnly] = useState(me.womenOnly);
  const [gone, setGone] = useState<string[]>([]);
  const [match, setMatch] = useState<MatchState>(null);
  const [, start] = useTransition();
  const router = useRouter();

  const deck = useMemo(
    () =>
      candidates.filter(
        (c) =>
          !gone.includes(c.id) &&
          c.match.score >= threshold &&
          (!loc || c.profile.preferred_localities.includes(loc)) &&
          (!womenOnly || c.profile.traits.gender === "woman"),
      ),
    [candidates, gone, threshold, loc, womenOnly],
  );
  const top = deck[0];

  function swipe(dir: "like" | "pass" | "superlike") {
    if (!top) return;
    const target = top;
    setGone((g) => [...g, target.id]);
    start(async () => {
      const r = await swipeAction(target.id, dir);
      if ("error" in r && r.error) toast.error(r.error);
      else if ("matched" in r && r.matched) setMatch({ conversationId: r.conversationId, other: r.other, score: r.score });
    });
  }
  function undo() {
    start(async () => {
      const r = await undoSwipeAction();
      if ("targetId" in r && r.targetId) {
        setGone((g) => g.filter((x) => x !== r.targetId));
        toast("Brought them back");
      } else toast(r.error ?? "Nothing to undo");
    });
  }

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "SELECT") return;
      if (e.key === "ArrowRight") swipe("like");
      if (e.key === "ArrowLeft") swipe("pass");
      if (e.key === "ArrowUp") {
        e.preventDefault();
        swipe("superlike");
      }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  });

  const countAt = (t: number) => candidates.filter((c) => !gone.includes(c.id) && c.match.score >= t).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)_260px]">
      {/* Filters */}
      <aside className="space-y-5 rounded-[16px] border border-line bg-white p-5 lg:sticky lg:top-24 lg:self-start">
        <p className="flex items-center gap-2 font-semibold"><SlidersHorizontal className="h-4 w-4" /> Filters</p>
        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-[13px] font-semibold text-ink-2">Minimum match</p>
            <p className="num text-lg font-semibold">{threshold}%</p>
          </div>
          <input type="range" min={60} max={95} step={5} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="mt-2 w-full accent-[#c2562f]" aria-label="Minimum match" />
          <p className="mt-1 text-xs text-muted">{countAt(threshold)} people at {threshold}%+</p>
          {threshold !== 90 && defaultThreshold < 90 && <p className="mt-1 text-xs text-muted">Few people at 90%+ right now — we eased it to {defaultThreshold}%.</p>}
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold text-ink-2">Looking in</p>
          <Select value={loc} onChange={(e) => setLoc(e.target.value)}>
            <option value="">Any locality</option>
            {LOCALITIES.map((l) => (
              <option key={l.slug} value={l.slug}>{l.name}</option>
            ))}
          </Select>
        </div>
        {me.gender === "woman" && (
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-ink-2">Women-only</p>
            <Switch checked={womenOnly} onChange={setWomenOnly} label={womenOnly ? "Only women" : "Everyone"} />
          </div>
        )}
        <p className="rounded-[10px] bg-sand px-3 py-2.5 text-xs leading-relaxed text-ink-2">Dealbreakers already hide incompatible people. Chat opens only when you both like each other.</p>
        <div className="flex gap-2">
          <ButtonLink href="/onboarding" size="sm" variant="outline" className="flex-1">Edit profile</ButtonLink>
          <ButtonLink href="/flatmates/matches" size="sm" variant="outline" className="flex-1">Matches</ButtonLink>
        </div>
      </aside>

      {/* Deck */}
      <div className="mx-auto w-full max-w-[420px]">
        <div className="relative h-[620px]">
          <AnimatePresence>
            {deck.slice(0, 3).reverse().map((c) => (
              <SwipeCard key={c.id} c={c} isTop={c.id === top?.id} depth={deck.indexOf(c)} onSwipe={swipe} />
            ))}
          </AnimatePresence>
          {!top && (
            <div className="absolute inset-0 grid place-items-center">
              <Empty
                icon={<Sparkles className="h-8 w-8" />}
                title="You're all caught up"
                body={threshold > 60 ? "Lower the minimum match to see more people, or check back soon — new profiles join daily." : "Check back soon — new profiles join every day."}
                action={threshold > 60 ? <Button size="sm" onClick={() => setThreshold((t) => Math.max(60, t - 10))}>Show {Math.max(60, threshold - 10)}%+ matches</Button> : <ButtonLink href="/flatmates/matches" size="sm">See your matches</ButtonLink>}
              />
            </div>
          )}
        </div>
        <div className="mt-5 flex items-center justify-center gap-4">
          <button onClick={undo} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-muted transition hover:scale-105 hover:text-ink" aria-label="Undo">
            <RotateCcw className="h-5 w-5" />
          </button>
          <button disabled={!top} onClick={() => swipe("pass")} className="grid h-16 w-16 place-items-center rounded-full border border-line bg-white text-danger shadow-sm transition hover:scale-105 disabled:opacity-40" aria-label="Pass">
            <X className="h-7 w-7" />
          </button>
          <button disabled={!top} onClick={() => swipe("superlike")} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-sky shadow-sm transition hover:scale-105 disabled:opacity-40" aria-label="Superlike">
            <Star className="h-5 w-5" />
          </button>
          <button disabled={!top} onClick={() => swipe("like")} className="grid h-16 w-16 place-items-center rounded-full bg-terra text-white shadow-[var(--shadow-hover)] transition hover:scale-105 disabled:opacity-40" aria-label="Like">
            <Heart className="h-7 w-7 fill-white" />
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">Drag the card, or use ← pass · → like · ↑ superlike</p>
      </div>

      {/* Why panel */}
      <aside className="hidden space-y-4 lg:block lg:sticky lg:top-24 lg:self-start">
        {top && (
          <div className="rounded-[16px] border border-line bg-white p-5">
            <p className="eyebrow">Why you match</p>
            <div className="mt-3 flex items-center gap-3">
              <Ring value={top.match.score} size={64} />
              <p className="text-sm text-ink-2">{top.match.score >= 90 ? "Exceptional fit" : top.match.score >= 80 ? "Strong fit" : "Good fit"} with {top.name.split(" ")[0]}</p>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {top.match.reasons.map((r) => (
                <li key={r} className="flex gap-2"><span className="text-cubbon">✓</span> {r}</li>
              ))}
              {top.match.conflicts.map((r) => (
                <li key={r} className="flex gap-2 text-muted"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-marigold" /> {r}</li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <Modal open={!!match} onClose={() => setMatch(null)} className="sm:max-w-md">
        {match && (
          <div className="overflow-hidden rounded-[16px] bg-night p-8 text-center text-white">
            <motion.p initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="display text-6xl">
              It&apos;s a <em className="text-terra">match</em>!
            </motion.p>
            <div className="mt-8 flex items-center justify-center">
              <motion.div initial={{ x: -40, rotate: -12 }} animate={{ x: 10, rotate: -6 }} className="h-28 w-24 overflow-hidden rounded-[14px] border-4 border-night bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {me.avatar && <img src={me.avatar} alt="" className="h-full w-full object-cover" />}
              </motion.div>
              <motion.div initial={{ x: 40, rotate: 12 }} animate={{ x: -10, rotate: 6 }} className="h-28 w-24 overflow-hidden rounded-[14px] border-4 border-night bg-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {match.other.avatar && <img src={match.other.avatar} alt="" className="h-full w-full object-cover" />}
              </motion.div>
            </div>
            <p className="mt-6 text-white/80">You and {match.other.name.split(" ")[0]} liked each other — {match.score}% compatible.</p>
            <div className="mt-8 flex flex-col gap-2">
              <Button variant="accent" size="lg" onClick={() => router.push(`/messages/${match.conversationId}`)}>Say hi 👋</Button>
              <Button variant="glass" onClick={() => setMatch(null)}>Keep swiping</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function SwipeCard({ c, isTop, depth, onSwipe }: { c: Candidate; isTop: boolean; depth: number; onSwipe: (d: "like" | "pass" | "superlike") => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-14, 14]);
  const likeOpacity = useTransform(x, [30, 140], [0, 1]);
  const passOpacity = useTransform(x, [-140, -30], [1, 0]);
  const t = c.profile.traits;
  const locs = c.profile.preferred_localities.map((s) => LOCALITIES.find((l) => l.slug === s)?.name).filter(Boolean).slice(0, 3);

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > 120 || info.velocity.x > 600) onSwipe("like");
    else if (info.offset.x < -120 || info.velocity.x < -600) onSwipe("pass");
    else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
  }

  return (
    <motion.article
      style={{ x, rotate, zIndex: 10 - depth }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={onDragEnd}
      initial={{ scale: 0.95, y: 16, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.04, y: depth * 14, opacity: 1 }}
      exit={{ x: x.get() >= 0 ? 520 : -520, opacity: 0, rotate: x.get() >= 0 ? 18 : -18, transition: { duration: 0.32 } }}
      transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
      className={cn("absolute inset-0 cursor-grab overflow-hidden rounded-[24px] bg-white shadow-[var(--shadow-pop)] active:cursor-grabbing", !isTop && "pointer-events-none")}
    >
      <div className="h-full overflow-y-auto no-scrollbar">
        <div className="relative h-[400px] bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.avatar && <img src={c.avatar} alt={c.name} draggable={false} className="h-full w-full select-none object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
          <motion.span style={{ opacity: likeOpacity }} className="absolute left-5 top-6 -rotate-12 rounded-[8px] border-4 border-cubbon px-3 py-1 text-2xl font-extrabold tracking-wider text-cubbon">LIKE</motion.span>
          <motion.span style={{ opacity: passOpacity }} className="absolute right-5 top-6 rotate-12 rounded-[8px] border-4 border-danger px-3 py-1 text-2xl font-extrabold tracking-wider text-danger">PASS</motion.span>
          <div className="absolute right-4 top-4 rounded-full bg-white/95 p-1">
            <Ring value={c.match.score} size={58} stroke={5} />
          </div>
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="flex items-center gap-2 text-3xl font-semibold">
              {c.name.split(" ")[0]}, {t.age}
              {c.verified && <BadgeCheck className="h-6 w-6 text-white" aria-label="Verified" />}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
              <Briefcase className="h-4 w-4" /> {OCC[t.occupation ?? ""] ?? "—"}{t.company_or_college ? ` · ${t.company_or_college}` : ""}
            </p>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-1.5">
            {c.match.reasons.slice(0, 4).map((r) => (
              <Badge key={r} tone="green">{r}</Badge>
            ))}
            {c.match.conflicts.slice(0, 2).map((r) => (
              <Badge key={r} tone="amber">{r}</Badge>
            ))}
          </div>
          {c.profile.bio && <p className="text-[15px] leading-relaxed text-ink-2">“{c.profile.bio}”</p>}
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Fact icon={t.sleep === "late" ? Moon : Sun} label={SLEEP_LABEL[t.sleep ?? ""] ?? "—"} />
            <Fact icon={Utensils} label={DIET_LABEL[t.diet ?? ""] ?? "—"} />
            <Fact icon={Sparkles} label={`Tidiness ${t.cleanliness ?? "–"}/5`} />
            <Fact icon={Languages} label={(t.languages ?? []).slice(0, 2).join(", ") || "—"} />
          </div>
          <div>
            <p className="eyebrow mb-1.5">Into</p>
            <p className="text-sm text-ink-2">{(t.hobbies ?? []).join(" · ")}</p>
          </div>
          <div className="flex items-start gap-1.5 text-sm text-muted">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{locs.join(", ")} · {formatINR(c.profile.budget_min, { compact: true })}–{formatINR(c.profile.budget_max, { compact: true })}/mo{c.profile.move_in_date ? ` · from ${new Date(c.profile.move_in_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}</span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function Fact({ icon: Icon, label }: { icon: typeof Sun; label: string }) {
  return (
    <span className="flex items-center gap-2 rounded-[10px] bg-sand px-3 py-2 text-ink-2">
      <Icon className="h-4 w-4 text-terra" /> {label}
    </span>
  );
}

export function NoProfileGate() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <Empty
        icon={<Heart className="h-8 w-8" />}
        title="First, tell us how you live"
        body="Flatmate matching runs on your lifestyle profile — sleep, food, tidiness, budget and dealbreakers. It takes about two minutes, or just chat with our concierge."
        action={<ButtonLink href="/onboarding" variant="accent">Build my profile</ButtonLink>}
      />
      <p className="mt-4 text-center text-sm text-muted">
        Already have one? <Link href="/onboarding" className="underline">Edit it here</Link>.
      </p>
    </div>
  );
}
