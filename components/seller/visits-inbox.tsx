"use client";

import { CalendarClock, Check, Clock, Video, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ownerVisitAction } from "@/app/actions/seller";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Input } from "@/components/ui/primitives";
import type { VisitStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Up {
  id: string;
  startsAt: string;
  proposedAt: string | null;
  status: VisitStatus;
  mode: "in_person" | "video";
  party: number;
  notes: string;
  agent: string | null;
  property: string;
  slug: string;
  photo: string;
  seeker: string;
  avatar: string | null;
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const TONE: Record<VisitStatus, "amber" | "green" | "sky" | "neutral" | "red"> = { requested: "amber", confirmed: "green", rescheduled: "sky", completed: "neutral", cancelled: "red" };
const LABEL: Record<VisitStatus, string> = { requested: "Needs your reply", confirmed: "Confirmed", rescheduled: "New time proposed", completed: "Completed", cancelled: "Cancelled" };

export function VisitsInbox({ upcoming, past }: { upcoming: Up[]; past: { id: string; startsAt: string; status: VisitStatus; property: string; seeker: string }[] }) {
  const [local, setLocal] = useState<Record<string, Partial<Up>>>({});
  const [proposing, setProposing] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const [when, setWhen] = useState("");
  const [, start] = useTransition();
  const router = useRouter();

  const act = (v: Up, status: VisitStatus, startsAt?: string) => {
    setLocal((l) => ({ ...l, [v.id]: { status, ...(startsAt ? { proposedAt: startsAt } : {}) } }));
    start(async () => {
      const r = await ownerVisitAction(v.id, status, startsAt);
      if (r.error) {
        toast.error(r.error);
        setLocal((l) => ({ ...l, [v.id]: {} }));
      } else {
        toast.success({ confirmed: "Visit confirmed — the seeker has been notified", rescheduled: "New time proposed", completed: "Marked as completed", cancelled: "Visit cancelled", requested: "" }[status]);
        router.refresh();
      }
    });
  };

  if (!upcoming.length && !past.length)
    return <p className="rounded-[16px] border border-dashed border-line bg-white p-6 text-sm text-muted">No visit requests yet. Seekers book inside the time windows you set on each listing.</p>;

  return (
    <div className="space-y-3">
      {upcoming.map((base) => {
        const v = { ...base, ...local[base.id] };
        const isPast = new Date(v.startsAt).getTime() < now;
        return (
          <div key={v.id} className={cn("rounded-[16px] border bg-white p-4", v.status === "requested" ? "border-terra/40" : "border-line")}>
            <div className="flex items-start gap-3">
              <Avatar src={v.avatar} name={v.seeker} size={40} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{v.seeker}</p>
                  <Badge tone={TONE[v.status]}>{LABEL[v.status]}</Badge>
                  {v.mode === "video" && (
                    <Badge tone="sky">
                      <Video className="h-3 w-3" /> Video
                    </Badge>
                  )}
                </div>
                <Link href={`/property/${v.slug}`} className="block truncate text-sm text-muted hover:underline">
                  {v.property}
                </Link>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <CalendarClock className="h-4 w-4 text-terra" /> {fmt(v.startsAt)} · {v.party} {v.party > 1 ? "people" : "person"}
                </p>
                {v.status === "rescheduled" && v.proposedAt && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-sky">
                    <Clock className="h-3.5 w-3.5" /> You proposed {fmt(v.proposedAt)} — waiting for the seeker
                  </p>
                )}
                {v.agent && <p className="mt-1 text-xs text-muted">Field agent: {v.agent}</p>}
                {v.notes && <p className="mt-2 rounded-[10px] bg-sand/70 px-3 py-2 text-sm text-ink-2">“{v.notes}”</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {v.status === "requested" && (
                <Button size="sm" variant="success" onClick={() => act(v, "confirmed")}>
                  <Check className="h-4 w-4" /> Confirm
                </Button>
              )}
              {(v.status === "requested" || v.status === "confirmed") && (
                <Button size="sm" variant="outline" onClick={() => { setProposing(proposing === v.id ? null : v.id); setWhen(""); }}>
                  <Clock className="h-4 w-4" /> Propose new time
                </Button>
              )}
              {v.status === "confirmed" && isPast && (
                <Button size="sm" variant="outline" onClick={() => act(v, "completed")}>
                  Mark completed
                </Button>
              )}
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => act(v, "cancelled")}>
                <X className="h-4 w-4" /> Cancel
              </Button>
            </div>
            {proposing === v.id && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[12px] bg-sand/70 p-3">
                <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="h-10 w-auto" />
                <Button
                  size="sm"
                  disabled={!when}
                  onClick={() => {
                    act(v, "rescheduled", new Date(`${when}:00+05:30`).toISOString());
                    setProposing(null);
                  }}
                >
                  Send proposal
                </Button>
                <span className="text-xs text-muted">Bangalore time</span>
              </div>
            )}
          </div>
        );
      })}
      {past.length > 0 && (
        <details className="rounded-[16px] border border-line bg-white p-4">
          <summary className="cursor-pointer text-sm font-semibold">Past visits ({past.length})</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {past.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 text-muted">
                <span className="truncate">
                  {p.seeker} · {p.property}
                </span>
                <span className="shrink-0">{LABEL[p.status]}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
