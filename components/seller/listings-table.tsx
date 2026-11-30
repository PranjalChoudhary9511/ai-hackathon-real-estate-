"use client";

import { Archive, CheckCheck, ExternalLink, MoreHorizontal, Pencil, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { listingStatusAction } from "@/app/actions/seller";
import { Button } from "@/components/ui/button";
import { Badge, Modal, Ring } from "@/components/ui/primitives";
import { cn, daysAgo, priceLabel } from "@/lib/utils";
import type { ListingStatus } from "@/lib/types";

export interface Row {
  id: string;
  slug: string;
  title: string;
  status: ListingStatus;
  locality: string;
  photo: string;
  price: number;
  intent: string;
  category: string;
  views: number;
  visits: number;
  pendingVisits: number;
  leads: number;
  completeness: number;
  lastConfirmed: string | null;
  step: number;
  rejectReason: string | null;
  verified: boolean;
}

const STATUS: Record<ListingStatus, { label: string; tone: "green" | "amber" | "neutral" | "red" | "ink" | "sky" }> = {
  live: { label: "Live", tone: "green" },
  pending_review: { label: "In review", tone: "amber" },
  draft: { label: "Draft", tone: "neutral" },
  rented: { label: "Rented", tone: "sky" },
  sold: { label: "Sold", tone: "sky" },
  archived: { label: "Archived", tone: "neutral" },
  rejected: { label: "Needs changes", tone: "red" },
};

type Act = "rented" | "sold" | "archived" | "relist" | "reconfirm" | "delete";

export function ListingsTable({ rows }: { rows: Row[] }) {
  const [optimistic, setOptimistic] = useState<Record<string, Partial<Row>>>({});
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [, start] = useTransition();
  const router = useRouter();

  const act = (r: Row, a: Act, patch?: Partial<Row>) => {
    if (patch) setOptimistic((o) => ({ ...o, [r.id]: { ...o[r.id], ...patch } }));
    start(async () => {
      const res = await listingStatusAction(r.id, a);
      if (res.error) {
        toast.error(res.error);
        setOptimistic((o) => ({ ...o, [r.id]: {} }));
      } else {
        toast.success(
          { reconfirm: "Availability re-confirmed for 14 days", rented: "Marked as rented", sold: "Marked as sold", archived: "Archived", relist: "Relisted", delete: "Listing deleted" }[a],
        );
        router.refresh();
      }
    });
  };

  return (
    <>
      <div className="overflow-hidden rounded-[16px] border border-line bg-white">
        <ul className="divide-y divide-line">
          {rows.map((base) => {
            const r = { ...base, ...optimistic[base.id] };
            const age = daysAgo(r.lastConfirmed);
            const stale = r.status === "live" && (age === null || age >= 10);
            const s = STATUS[r.status];
            const editStep = r.status === "draft" || r.status === "rejected" ? Math.min(7, Math.max(1, r.step)) : 1;
            return (
              <li key={r.id} className="flex flex-col gap-4 p-4 md:flex-row md:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-[10px] bg-sand">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.photo && <img src={r.photo.replace("w=1600", "w=300")} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      {r.verified && r.status === "live" && <Badge tone="green">Verified</Badge>}
                      {r.pendingVisits > 0 && <Badge tone="terra">{r.pendingVisits} visit request{r.pendingVisits > 1 ? "s" : ""}</Badge>}
                    </div>
                    <p className="mt-1 truncate font-semibold">{r.title}</p>
                    <p className="truncate text-xs text-muted">
                      {r.locality} · {r.price > 0 ? priceLabel(r) : "no price yet"}
                    </p>
                    {r.status === "rejected" && r.rejectReason && <p className="mt-1 text-xs text-danger">Desk: {r.rejectReason}</p>}
                    {r.status === "live" && (
                      <p className={cn("mt-1 text-xs", stale ? "text-[#9a6a00]" : "text-cubbon")}>
                        ● Confirmed available {age === null ? "never" : age === 0 ? "today" : `${age}d ago`}
                        {stale && ` — hides in ${Math.max(0, 14 - (age ?? 14))}d`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-5 text-center text-xs text-muted md:w-64 md:justify-between">
                  <Ring value={r.completeness} size={40} stroke={4} />
                  <div>
                    <p className="text-base font-semibold text-ink num">{r.views.toLocaleString("en-IN")}</p>views
                  </div>
                  <div>
                    <p className="text-base font-semibold text-ink num">{r.visits}</p>visits
                  </div>
                  <div>
                    <p className="text-base font-semibold text-ink num">{r.leads}</p>leads
                  </div>
                </div>
                <div className="flex items-center gap-2 md:w-auto">
                  {r.status === "live" && (
                    <Button size="sm" variant={stale ? "accent" : "outline"} onClick={() => act(r, "reconfirm", { lastConfirmed: new Date().toISOString() })}>
                      <RefreshCw className="h-4 w-4" /> Re-confirm available
                    </Button>
                  )}
                  {(r.status === "draft" || r.status === "rejected") && (
                    <Link href={`/sell/new/${r.id}/${editStep}`} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-ink px-3.5 text-sm font-medium text-white hover:bg-ink-2">
                      <Pencil className="h-4 w-4" /> Continue
                    </Link>
                  )}
                  <RowMenu r={r} editStep={editStep} onAct={(a, p) => (a === "delete" ? setConfirmDelete(r) : act(r, a, p))} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete listing?">
        <div className="p-5">
          <p className="text-sm text-ink-2">
            This permanently deletes <strong>{confirmDelete?.title}</strong> with its photos, 360° tour, metrics and visit history. This can’t be undone — archive it instead if you might relist.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const r = confirmDelete!;
                setConfirmDelete(null);
                act(r, "delete");
              }}
            >
              <Trash2 className="h-4 w-4" /> Delete permanently
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function RowMenu({ r, editStep, onAct }: { r: Row; editStep: number; onAct: (a: Act, p?: Partial<Row>) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, []);
  const item = "flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-sm text-ink-2 hover:bg-sand hover:text-ink";
  const closed = ["rented", "sold", "archived"].includes(r.status);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} aria-label="Listing actions" className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-sand">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-52 rounded-[12px] border border-line bg-white p-1.5 shadow-[var(--shadow-pop)]" onClick={() => setOpen(false)}>
          <Link href={`/sell/new/${r.id}/${editStep}`} className={item}>
            <Pencil className="h-4 w-4" /> Edit listing
          </Link>
          <Link href={`/property/${r.slug}`} target="_blank" className={item}>
            <ExternalLink className="h-4 w-4" /> Preview as buyer
          </Link>
          {r.status === "live" && (
            <button className={item} onClick={() => onAct(r.intent === "sale" ? "sold" : "rented", { status: r.intent === "sale" ? "sold" : "rented" })}>
              <CheckCheck className="h-4 w-4" /> Mark {r.intent === "sale" ? "sold" : "rented"}
            </button>
          )}
          {closed && (
            <button className={item} onClick={() => onAct("relist", { status: r.verified ? "live" : "pending_review" })}>
              <RotateCcw className="h-4 w-4" /> Relist
            </button>
          )}
          {r.status !== "archived" && r.status !== "draft" && (
            <button className={item} onClick={() => onAct("archived", { status: "archived" })}>
              <Archive className="h-4 w-4" /> Archive
            </button>
          )}
          <button className={cn(item, "text-danger hover:text-danger")} onClick={() => onAct("delete")}>
            <Trash2 className="h-4 w-4" /> Delete…
          </button>
        </div>
      )}
    </div>
  );
}
