"use client";

import { CalendarPlus, CheckCircle2, Clock, MapPin, Video, XCircle } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateVisitAction } from "@/app/actions/visits";
import { Button } from "@/components/ui/button";
import { Badge, Empty, Input } from "@/components/ui/primitives";
import type { VisitRow } from "@/lib/data/visits";
import { cn, nowMs } from "@/lib/utils";

const TONE = { requested: "amber", confirmed: "green", rescheduled: "sky", completed: "neutral", cancelled: "red" } as const;
const LABEL = { requested: "Awaiting owner", confirmed: "Confirmed", rescheduled: "New time proposed", completed: "Completed", cancelled: "Cancelled" } as const;

const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Seeker's view of their visits (owner inbox lives in /seller). */
export function VisitList({ rows }: { rows: VisitRow[] }) {
  if (!rows.length) return <Empty icon={<CalendarPlus className="h-8 w-8" />} title="No visits yet" body="Book a slot from any listing — it's free, and the owner confirms within hours." action={<Link href="/search?mode=rent" className="font-semibold underline">Find a home</Link>} />;
  const upcoming = rows.filter((r) => ["requested", "confirmed", "rescheduled"].includes(r.visit.status) && new Date(r.visit.starts_at).getTime() > nowMs() - 3600000);
  const past = rows.filter((r) => !upcoming.includes(r));
  return (
    <div className="space-y-10">
      <section>
        <h3 className="mb-4 text-lg font-semibold">Upcoming</h3>
        {upcoming.length ? <div className="grid gap-4 lg:grid-cols-2">{upcoming.map((r) => <VisitCard key={r.visit.id} row={r} />)}</div> : <p className="text-sm text-muted">Nothing scheduled.</p>}
      </section>
      {past.length > 0 && (
        <section>
          <h3 className="mb-4 text-lg font-semibold">Past & cancelled</h3>
          <div className="grid gap-4 lg:grid-cols-2">{past.map((r) => <VisitCard key={r.visit.id} row={r} />)}</div>
        </section>
      )}
    </div>
  );
}

function VisitCard({ row }: { row: VisitRow }) {
  const { visit: v, property: p } = row;
  const [pending, start] = useTransition();
  const [moving, setMoving] = useState(false);
  const [when, setWhen] = useState("");
  const act = (status: Parameters<typeof updateVisitAction>[1], startsAt?: string) =>
    start(async () => {
      const r = await updateVisitAction(v.id, status, startsAt);
      if (r.error) toast.error(r.error);
      else toast.success(status === "cancelled" ? "Visit cancelled" : status === "confirmed" ? "New time accepted" : "Time change requested");
      setMoving(false);
    });
  const active = ["requested", "confirmed", "rescheduled"].includes(v.status);
  return (
    <div className={cn("flex gap-4 rounded-[16px] border border-line bg-white p-4 transition", pending && "opacity-60")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.photo.replace("w=1600", "w=400")} alt="" className="h-28 w-28 shrink-0 rounded-[12px] object-cover" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/property/${p.slug}`} className="line-clamp-1 font-semibold hover:underline">{p.title}</Link>
          <Badge tone={TONE[v.status]}>{LABEL[v.status]}</Badge>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-3.5 w-3.5" /> {p.locality}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm">
          {v.mode === "video" ? <Video className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />} {fmt(v.starts_at)} · {v.mode === "video" ? "Video tour" : "In person"} · {v.party_size} {v.party_size > 1 ? "people" : "person"}
        </p>
        {v.status === "rescheduled" && v.proposed_at && (
          <div className="mt-2 rounded-[10px] bg-sky-50 p-2.5 text-sm text-sky">
            Owner proposed <b>{fmt(v.proposed_at)}</b>
            <div className="mt-2 flex gap-2">
              <Button size="sm" onClick={() => act("confirmed")}><CheckCircle2 className="h-4 w-4" /> Accept</Button>
              <Button size="sm" variant="outline" onClick={() => setMoving(true)}>Suggest another</Button>
            </div>
          </div>
        )}
        {v.assigned_agent && v.status === "confirmed" && <p className="mt-1 text-xs text-cubbon">Every Space host: {v.assigned_agent}</p>}
        {active && (
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`/api/visits/${v.id}/ics`} className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-line px-3 text-xs font-medium hover:bg-sand"><CalendarPlus className="h-3.5 w-3.5" /> Add to calendar</a>
            <button onClick={() => setMoving((m) => !m)} className="h-8 rounded-[8px] border border-line px-3 text-xs font-medium hover:bg-sand">Reschedule</button>
            <button onClick={() => act("cancelled")} className="inline-flex h-8 items-center gap-1 rounded-[8px] px-3 text-xs font-medium text-danger hover:bg-danger-50"><XCircle className="h-3.5 w-3.5" /> Cancel</button>
          </div>
        )}
        {moving && (
          <div className="mt-3 flex gap-2">
            <Input type="datetime-local" className="h-9 text-sm" value={when} onChange={(e) => setWhen(e.target.value)} />
            <Button size="sm" disabled={!when} onClick={() => act("rescheduled", `${when}:00+05:30`)}>Send</Button>
          </div>
        )}
      </div>
    </div>
  );
}
