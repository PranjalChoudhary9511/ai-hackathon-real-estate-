"use client";

import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck2, CheckCircle2, Info, MessageCircle, Users, Video, Footprints } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { bookVisitAction } from "@/app/actions/visits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/primitives";
import { useFunnel } from "@/lib/stores/funnel";
import type { Property, VisitSlot } from "@/lib/types";
import { cn, formatINR, nowMs, priceLabel } from "@/lib/utils";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Bangalore "today" as y-m-d + weekday, regardless of viewer timezone. */
function istDays(n: number) {
  const out: { ymd: string; weekday: number; label: string; date: number; month: string }[] = [];
  const now = new Date(nowMs() + 330 * 60000);
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    out.push({ ymd: d.toISOString().slice(0, 10), weekday: d.getUTCDay(), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : DAY[d.getUTCDay()]!, date: d.getUTCDate(), month: d.toLocaleString("en-IN", { month: "short", timeZone: "UTC" }) });
  }
  return out;
}

function times(start: string, end: string) {
  const res: string[] = [];
  let [h, m] = start.split(":").map(Number) as [number, number];
  const [eh, em] = end.split(":").map(Number) as [number, number];
  while (h * 60 + m < eh * 60 + em) {
    res.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    m += 30;
    if (m >= 60) { h++; m -= 60; }
  }
  return res;
}
const fmt = (t: string) => {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export function VisitBooker({ property, slots, taken, localityAvg, isOwner, onMessage, insight }: { property: Property; slots: VisitSlot[]; taken: string[]; localityAvg: number; isOwner: boolean; onMessage?: React.ReactNode; insight?: React.ReactNode }) {
  const days = useMemo(() => {
    const takenMs = new Set(taken.map((t) => new Date(t).getTime()));
    const soon = nowMs() + 60 * 60000;
    return istDays(14).filter((d) =>
      slots
        .filter((s) => s.weekday === d.weekday)
        .flatMap((s) => times(s.start_time, s.end_time))
        .some((t) => {
          const ms = new Date(`${d.ymd}T${t}:00+05:30`).getTime();
          return ms > soon && !takenMs.has(ms);
        }),
    );
  }, [slots, taken]);
  const [day, setDay] = useState(days[0]?.ymd ?? "");
  const [time, setTime] = useState<string | null>(null);
  const [mode, setMode] = useState<"in_person" | "video">("in_person");
  const [party, setParty] = useState(1);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const dayInfo = days.find((d) => d.ymd === day);
  const takenSet = new Set(taken.map((t) => new Date(t).getTime()));
  const now = nowMs();
  const groups = useMemo(() => {
    if (!dayInfo) return [];
    const all = slots.filter((s) => s.weekday === dayInfo.weekday).flatMap((s) => times(s.start_time, s.end_time));
    const uniq = [...new Set(all)].sort();
    const parts: { label: string; items: string[] }[] = [
      { label: "Morning", items: uniq.filter((t) => t < "12:00") },
      { label: "Afternoon", items: uniq.filter((t) => t >= "12:00" && t < "16:00") },
      { label: "Evening", items: uniq.filter((t) => t >= "16:00") },
    ];
    return parts.filter((p) => p.items.length);
  }, [dayInfo, slots]);

  const commercial = ["office", "coworking", "retail"].includes(property.category);
  const isSale = property.intent === "sale";
  const monthly = property.price + (property.maintenance || 0);
  const fairBase = isSale ? localityAvg * property.area_sqft : localityAvg * (commercial ? 1 : 0.55 + property.bhk * 0.24);
  const delta = fairBase ? (property.price - fairBase) / fairBase : 0;
  const meterPos = Math.max(4, Math.min(96, 50 + delta * 120));

  const send = (v: { startsAt: string; mode: "in_person" | "video"; party: number; notes: string }) =>
    start(async () => {
      const r = await bookVisitAction({ propertyId: property.id, startsAt: v.startsAt, mode: v.mode, partySize: v.party, notes: v.notes });
      if ("needsLogin" in r) {
        // Sign up in place; we hand the exact slot back afterwards.
        useFunnel.getState().openAuth("visit", { pending: { kind: "visit", propertyId: property.id, ...v } });
        return;
      }
      if (r.error) return void toast.error(r.error);
      setDone(v.startsAt);
      toast.success("Visit requested — the owner will confirm shortly.");
    });
  const book = () => {
    if (!time || !day) return;
    send({ startsAt: `${day}T${time}:00+05:30`, mode, party, notes });
  };

  // Back from signing in: restore their slot and let them confirm with one tap (never auto-book).
  const authed = useFunnel((s) => s.authed);
  useEffect(() => {
    if (!authed) return;
    const p = useFunnel.getState().takePending("visit", property.id);
    if (!p) return;
    const [ymd, rest] = p.startsAt.split("T") as [string, string];
    const hm = rest.slice(0, 5);
    if (!days.some((d) => d.ymd === ymd)) return;
    /* eslint-disable react-hooks/set-state-in-effect -- one-off restore from an external store */
    setDay(ymd);
    setTime(hm);
    setMode(p.mode);
    setParty(p.party);
    setNotes(p.notes);
    /* eslint-enable react-hooks/set-state-in-effect */
    const label = days.find((d) => d.ymd === ymd)?.label ?? ymd;
    toast.success(`You're in. Your ${label} ${fmt(hm)} slot is still selected.`, {
      duration: 12000,
      action: { label: "Request visit", onClick: () => send({ startsAt: p.startsAt, mode: p.mode, party: p.party, notes: p.notes }) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when sign-in completes
  }, [authed]);

  return (
    <div id="visit" className="rounded-[16px] border border-line bg-white p-5 shadow-[0_1px_0_rgba(0,0,0,0.02)] md:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-3xl font-semibold tracking-tight num">{priceLabel(property)}</p>
        {property.category !== "coworking" && !isSale && <span className="text-sm text-muted">+ {formatINR(property.maintenance)} maint.</span>}
      </div>
      {/* breakdown */}
      <div className="mt-4 space-y-1.5 rounded-[12px] bg-sand/70 p-4 text-sm">
        {isSale ? (
          <>
            <Row k="Price" v={formatINR(property.price, { compact: true })} />
            <Row k="Stamp duty (~5%)" v={formatINR(property.price * 0.05, { compact: true })} />
            <Row k="Registration (1%)" v={formatINR(property.price * 0.01, { compact: true })} />
            <Row k="Est. total outlay" v={formatINR(property.price * 1.06, { compact: true })} strong />
            <Row k="Price / sq ft" v={formatINR(property.price / property.area_sqft)} />
          </>
        ) : (
          <>
            <Row k={property.category === "coworking" ? "Per seat / month" : "Rent / month"} v={formatINR(property.price)} />
            {property.category !== "coworking" && <Row k="Maintenance" v={formatINR(property.maintenance)} />}
            {property.category !== "coworking" && <Row k="Monthly outflow" v={formatINR(monthly)} strong />}
            <Row k={`Deposit (${property.deposit_months} mo)`} v={formatINR(property.price * property.deposit_months)} />
            <Row k="Brokerage" v="₹0" />
          </>
        )}
      </div>
      {property.deposit_months > 3 && !isSale && (
        <p className="mt-2 flex gap-1.5 text-xs text-[#9a6a00]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Deposit is above the 3-month cap in the Karnataka Rent Act — you can negotiate.</p>
      )}
      {fairBase > 0 && property.category !== "coworking" && (
        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted"><span>Below market</span><span>Fair</span><span>Above</span></div>
          <div className="relative mt-1.5 h-2 rounded-full bg-gradient-to-r from-cubbon via-marigold to-danger">
            <motion.span initial={{ left: "50%" }} animate={{ left: `${meterPos}%` }} transition={{ duration: 0.8, ease: [0.2, 0, 0, 1] }} className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow" />
          </div>
          <p className="mt-1.5 text-xs text-muted">{Math.abs(delta) < 0.06 ? "In line with" : delta < 0 ? `${Math.round(-delta * 100)}% below` : `${Math.round(delta * 100)}% above`} similar homes in this locality</p>
        </div>
      )}

      {insight && <div className="mt-4">{insight}</div>}

      <div className="my-5 h-px bg-line" />

      {isOwner ? (
        <p className="rounded-[10px] bg-sky-50 p-4 text-sm text-sky">This is your listing. Visit requests appear in your <Link href="/seller" className="font-semibold underline">seller dashboard</Link>.</p>
      ) : done ? (
        <AnimatePresence>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-cubbon" />
            <p className="mt-2 text-lg font-semibold">Visit requested</p>
            <p className="text-sm text-muted">{new Date(done).toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</p>
            <div className="mt-4 grid gap-2">
              <Link href="/dashboard/visits" className="text-sm font-semibold underline">Track it in your dashboard</Link>
            </div>
          </motion.div>
        </AnimatePresence>
      ) : (
        <>
          <p className="flex items-center gap-2 font-semibold"><CalendarCheck2 className="h-4 w-4 text-terra" /> Book a free visit</p>
          {days.length === 0 ? (
            <p className="mt-2 text-sm text-muted">The owner hasn&apos;t opened visit slots yet. Message them to ask.</p>
          ) : (
            <>
              <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                {days.slice(0, 10).map((d) => (
                  <button key={d.ymd} onClick={() => { setDay(d.ymd); setTime(null); }} className={cn("flex w-16 shrink-0 flex-col items-center rounded-[12px] border py-2 transition", d.ymd === day ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40")}>
                    <span className="text-[11px] opacity-80">{d.label}</span>
                    <span className="text-lg font-semibold num">{d.date}</span>
                    <span className="text-[11px] opacity-70">{d.month}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-3">
                {groups.map((g) => (
                  <div key={g.label}>
                    <p className="mb-1.5 text-xs font-semibold text-muted">{g.label}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.items.map((t) => {
                        const ms = new Date(`${day}T${t}:00+05:30`).getTime();
                        const disabled = takenSet.has(ms) || ms < now + 60 * 60000;
                        return (
                          <button key={t} disabled={disabled} onClick={() => setTime(t)} className={cn("rounded-full border px-3 py-1.5 text-[13px] font-medium transition num", time === t ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40", disabled && "cursor-not-allowed border-dashed text-muted/50 line-through")}>
                            {fmt(t)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {([["in_person", "In person", Footprints], ["video", "Video tour", Video]] as const).map(([v, label, Icon]) => (
                  <button key={v} onClick={() => setMode(v)} className={cn("flex items-center justify-center gap-2 rounded-[10px] border py-2.5 text-sm font-medium", mode === v ? "border-ink bg-sand" : "border-line")}>
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
              <AnimatePresence>
                {time && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="mt-4 flex items-center justify-between rounded-[10px] border border-line px-3 py-2">
                      <span className="flex items-center gap-2 text-sm"><Users className="h-4 w-4 text-muted" /> People visiting</span>
                      <span className="flex items-center gap-3">
                        <button onClick={() => setParty((p) => Math.max(1, p - 1))} className="h-7 w-7 rounded-full border border-line">−</button>
                        <span className="w-4 text-center num">{party}</span>
                        <button onClick={() => setParty((p) => Math.min(8, p + 1))} className="h-7 w-7 rounded-full border border-line">+</button>
                      </span>
                    </div>
                    <Textarea className="mt-2 min-h-16 text-sm" placeholder="Anything the owner should know? (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </motion.div>
                )}
              </AnimatePresence>
              <Button className="mt-4 w-full" size="lg" disabled={!time || pending} onClick={book}>
                {pending ? "Booking…" : time ? `Request ${fmt(time)}, ${dayInfo?.label}` : "Pick a time"}
              </Button>
              <p className="mt-2 text-center text-xs text-muted">Free · no token amount · owner confirms within hours</p>
            </>
          )}
          {onMessage && <div className="mt-3">{onMessage}</div>}
        </>
      )}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between", strong && "border-t border-line pt-1.5 font-semibold")}>
      <span className={strong ? "" : "text-ink-2"}>{k}</span>
      <span className="num">{v}</span>
    </div>
  );
}

export function MessageOwnerIcon() {
  return <MessageCircle className="h-4 w-4" />;
}
