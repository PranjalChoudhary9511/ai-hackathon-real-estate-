"use client";

import { BadgeCheck, Check, CheckCircle2, CircleDashed, ExternalLink, FileText, Loader2, Rotate3d, ShieldCheck, UserCheck, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { assignVisitAction, decideKycAction, loadMetricsAction, reviewListingAction, verifyMetricsAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Empty, Input, Modal, Ring, Select, Tabs, Textarea } from "@/components/ui/primitives";
import { formatMetric } from "@/lib/metrics/definitions";
import type { MetricDefinition, PropertyMetric, VisitStatus } from "@/lib/types";
import { CATEGORY_LABEL, cn, INTENT_LABEL, priceLabel, relativeDays } from "@/lib/utils";

interface Q {
  id: string;
  slug: string;
  title: string;
  locality: string;
  price: number;
  intent: string;
  category: string;
  area: number;
  bhk: number;
  photos: string[];
  scenes: number;
  score: number;
  checks: { label: string; ok: boolean }[];
  owner: { name: string; kyc: string; avatar: string | null } | null;
  updated: string;
  description: string;
}
interface K { id: string; name: string; profileName: string; avatar: string | null; last4: string; pan: string | null; ref: string; docType: string | null; nameMatch: boolean; created: string; hasDoc: boolean }
interface V { id: string; startsAt: string; status: VisitStatus; agent: string | null; mode: string; property: string; slug: string; locality: string; seeker: string }

type Tab = "review" | "metrics" | "kyc" | "visits";
const AGENTS = ["Rakesh (South)", "Divya (East / Whitefield)", "Imran (ORR & HSR)", "Lakshmi (North / Hebbal)", "Joel (Central)"];

export function AdminDesk({ queue, kyc, visits, verifiable }: { queue: Q[]; kyc: K[]; visits: V[]; verifiable: { id: string; title: string; locality: string }[] }) {
  const [tab, setTab] = useState<Tab>("review");
  return (
    <div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "review", label: `Review queue · ${queue.length}` },
          { id: "metrics", label: "Metric verification" },
          { id: "kyc", label: `KYC · ${kyc.length}` },
          { id: "visits", label: `Visits · ${visits.length}` },
        ]}
      />
      <div className="mt-6">
        {tab === "review" && <Review queue={queue} />}
        {tab === "metrics" && <Metrics options={verifiable} />}
        {tab === "kyc" && <Kyc items={kyc} />}
        {tab === "visits" && <Visits items={visits} />}
      </div>
    </div>
  );
}

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (fn: () => Promise<{ error?: string } | undefined | Record<string, never>>, ok: string, after?: () => void) =>
    start(async () => {
      try {
        const r = (await fn()) as { error?: string } | undefined;
        if (r?.error) toast.error(r.error);
        else {
          toast.success(ok);
          after?.();
          router.refresh();
        }
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  return { pending, go };
}

/* ── Review queue ── */
function Review({ queue }: { queue: Q[] }) {
  const { pending, go } = useAct();
  const [rejecting, setRejecting] = useState<Q | null>(null);
  const [reason, setReason] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  const items = queue.filter((q) => !hidden.includes(q.id));
  if (!items.length) return <Empty icon={<CheckCircle2 className="h-8 w-8" />} title="Queue is clear" body="New submissions from owners land here." />;
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((q) => (
          <article key={q.id} className="overflow-hidden rounded-[16px] border border-line bg-white">
            <div className="grid grid-cols-4 gap-0.5 bg-sand">
              {(q.photos.length ? q.photos : [""]).slice(0, 4).map((p, i) => (
                <div key={i} className={cn("aspect-[4/3] bg-sand", i === 0 && "col-span-2 row-span-2")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p && <img src={p.replace("w=1600", "w=500")} alt="" className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{INTENT_LABEL[q.intent]}</Badge>
                    <Badge>{CATEGORY_LABEL[q.category]}</Badge>
                    {q.scenes > 0 && (
                      <Badge tone="terra">
                        <Rotate3d className="h-3 w-3" /> {q.scenes} scenes
                      </Badge>
                    )}
                  </div>
                  <p className="mt-2 truncate text-lg font-semibold">{q.title}</p>
                  <p className="text-sm text-muted">
                    {q.locality} · {q.area.toLocaleString("en-IN")} sq ft · {q.price ? priceLabel(q) : "no price"}
                  </p>
                </div>
                <Ring value={q.score} size={52} stroke={5} />
              </div>
              {q.owner && (
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <Avatar src={q.owner.avatar} name={q.owner.name} size={28} />
                  <span className="font-medium">{q.owner.name}</span>
                  <Badge tone={q.owner.kyc === "verified" ? "green" : "amber"}>{q.owner.kyc === "verified" ? "KYC verified" : `KYC ${q.owner.kyc}`}</Badge>
                  <span className="ml-auto text-xs text-muted">submitted {relativeDays(q.updated)}</span>
                </div>
              )}
              <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
                {q.checks.map((c) => (
                  <li key={c.label} className={cn("flex items-start gap-1.5 text-xs", c.ok ? "text-ink-2" : "text-muted")}>
                    {c.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cubbon" /> : <CircleDashed className="h-3.5 w-3.5 shrink-0" />} {c.label}
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button size="sm" variant="success" disabled={pending} onClick={() => go(() => reviewListingAction(q.id, "approve"), "Approved — listing is live", () => setHidden((h) => [...h, q.id]))}>
                  <Check className="h-4 w-4" /> Approve & publish
                </Button>
                <Button size="sm" variant="outline" disabled={pending} onClick={() => { setRejecting(q); setReason(""); }}>
                  <X className="h-4 w-4" /> Request changes
                </Button>
                <Link href={`/property/${q.slug}`} target="_blank" className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-sky hover:underline">
                  Preview <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Request changes">
        <div className="space-y-4 p-5">
          <p className="text-sm text-muted">The owner sees this note on their dashboard and in the wizard.</p>
          <div className="flex flex-wrap gap-2">
            {["Photos look like stock images — upload real ones", "Add bathroom and kitchen photos", "Price seems off by a lot — please confirm", "Ownership document doesn't match the address"].map((r) => (
              <button key={r} onClick={() => setReason(r)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-ink/40">
                {r}
              </button>
            ))}
          </div>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What should the owner fix?" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={!reason.trim() || pending}
              onClick={() => {
                const q = rejecting!;
                go(() => reviewListingAction(q.id, "reject", reason), "Sent back to owner", () => { setHidden((h) => [...h, q.id]); setRejecting(null); });
              }}
            >
              Send back
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/* ── Metric verification ── */
type M = PropertyMetric & { def: MetricDefinition | null };
function Metrics({ options }: { options: { id: string; title: string; locality: string }[] }) {
  const [id, setId] = useState("");
  const [data, setData] = useState<{ property: { id: string; title: string; slug: string }; metrics: M[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const { pending, go } = useAct();

  const load = async (pid: string) => {
    setId(pid);
    setSel([]);
    if (!pid) return setData(null);
    setLoading(true);
    try {
      setData((await loadMetricsAction(pid)) as typeof data);
    } finally {
      setLoading(false);
    }
  };
  const apply = (keys: string[], verified: boolean) =>
    go(() => verifyMetricsAction(id, keys, verified), verified ? `Verified ${keys.length} metric(s)` : "Marked unverified", () => {
      setData((d) => d && { ...d, metrics: d.metrics.map((m) => (keys.includes(m.key) ? { ...m, verified, verified_by: verified ? "Every Space field team" : null } : m)) });
      setSel([]);
    });

  const unverified = data?.metrics.filter((m) => !m.verified && m.value !== null) ?? [];
  return (
    <div className="rounded-[16px] border border-line bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={id} onChange={(e) => load(e.target.value)} className="sm:max-w-md">
          <option value="">Choose a listing to verify…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title} — {o.locality}
            </option>
          ))}
        </Select>
        {data && (
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Button size="sm" variant="outline" disabled={!sel.length || pending} onClick={() => apply(sel, true)}>
              Verify selected ({sel.length})
            </Button>
            <Button size="sm" variant="success" disabled={!unverified.length || pending} onClick={() => apply(unverified.map((m) => m.key), true)}>
              <ShieldCheck className="h-4 w-4" /> Verify all answered ({unverified.length})
            </Button>
          </div>
        )}
      </div>
      {loading && <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-muted" />}
      {!data && !loading && <p className="mt-8 text-center text-sm text-muted">Field agents tick each metric after checking it on site. Verified metrics show a green tick to buyers.</p>}
      {data && !loading && (
        <div className="mt-5 max-h-[560px] overflow-auto rounded-[12px] border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-sand text-left text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="w-10 px-3 py-2" />
                <th className="px-3 py-2">Metric</th>
                <th className="px-3 py-2">Owner’s answer</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.metrics.map((m) => (
                <tr key={m.key} className="hover:bg-sand/40">
                  <td className="px-3 py-2">
                    <input type="checkbox" disabled={m.value === null} checked={sel.includes(m.key)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, m.key] : s.filter((x) => x !== m.key)))} className="h-4 w-4 accent-[#0e0e10]" aria-label={`Select ${m.def!.label}`} />
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-medium">{m.def!.label}</p>
                    <p className="text-[11px] text-muted">{m.def!.group}</p>
                  </td>
                  <td className="px-3 py-2 num">{formatMetric(m.def!, m.value)}</td>
                  <td className="px-3 py-2">
                    {m.verified ? (
                      <button onClick={() => apply([m.key], false)} className="inline-flex items-center gap-1 text-xs font-semibold text-cubbon hover:underline" title="Click to un-verify">
                        <BadgeCheck className="h-4 w-4" /> Verified
                      </button>
                    ) : m.value === null ? (
                      <span className="text-xs text-muted">Not shared</span>
                    ) : (
                      <button onClick={() => apply([m.key], true)} className="text-xs font-semibold text-sky hover:underline">
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── KYC ── */
function Kyc({ items }: { items: K[] }) {
  const { pending, go } = useAct();
  const [done, setDone] = useState<string[]>([]);
  const list = items.filter((k) => !done.includes(k.id));
  if (!list.length) return <Empty icon={<UserCheck className="h-8 w-8" />} title="No pending KYC" body="Owners whose document name didn't auto-match land here." />;
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {list.map((k) => (
        <li key={k.id} className="rounded-[16px] border border-line bg-white p-5">
          <div className="flex items-center gap-3">
            <Avatar src={k.avatar} name={k.profileName || k.name} size={44} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{k.name}</p>
              <p className="text-xs text-muted">
                Account: {k.profileName} · submitted {relativeDays(k.created)}
              </p>
            </div>
            <Badge tone={k.nameMatch ? "green" : "amber"}>{k.nameMatch ? "Name matched" : "Name mismatch"}</Badge>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-[10px] bg-sand/70 px-3 py-2">
              <dt className="text-xs text-muted">Aadhaar</dt>
              <dd className="font-mono">XXXX XXXX {k.last4}</dd>
            </div>
            <div className="rounded-[10px] bg-sand/70 px-3 py-2">
              <dt className="text-xs text-muted">PAN</dt>
              <dd className="font-mono">{k.pan ?? "—"}</dd>
            </div>
            <div className="rounded-[10px] bg-sand/70 px-3 py-2">
              <dt className="text-xs text-muted">Reference</dt>
              <dd className="font-mono text-xs">{k.ref}</dd>
            </div>
            <div className="rounded-[10px] bg-sand/70 px-3 py-2">
              <dt className="text-xs text-muted">Document</dt>
              <dd className="flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" /> {k.docType ?? "None"} {k.hasDoc ? "(private)" : ""}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="success" disabled={pending} onClick={() => go(() => decideKycAction(k.id, "verified"), "Owner verified", () => setDone((d) => [...d, k.id]))}>
              <Check className="h-4 w-4" /> Approve
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => go(() => decideKycAction(k.id, "rejected"), "KYC rejected", () => setDone((d) => [...d, k.id]))}>
              <X className="h-4 w-4" /> Reject
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ── Visits ── */
function Visits({ items }: { items: V[] }) {
  const { pending, go } = useAct();
  const [agents, setAgents] = useState<Record<string, string>>({});
  if (!items.length) return <Empty title="No upcoming visits" body="Visit requests from seekers appear here for field-agent dispatch." />;
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white">
      <ul className="divide-y divide-line">
        {items.map((v) => (
          <li key={v.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">
                  {new Date(v.startsAt).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}
                </p>
                <Badge tone={v.status === "confirmed" ? "green" : v.status === "rescheduled" ? "sky" : "amber"}>{v.status}</Badge>
                {v.mode === "video" && <Badge tone="sky">Video</Badge>}
              </div>
              <Link href={`/property/${v.slug}`} className="block truncate text-sm text-muted hover:underline">
                {v.property} · {v.locality}
              </Link>
              <p className="text-xs text-muted">Seeker: {v.seeker}</p>
            </div>
            <div className="flex items-center gap-2">
              <Input list="agents" value={agents[v.id] ?? v.agent ?? ""} onChange={(e) => setAgents((a) => ({ ...a, [v.id]: e.target.value }))} placeholder="Assign field agent" className="h-9 w-56 text-sm" />
              <Button size="sm" disabled={pending} onClick={() => go(() => assignVisitAction(v.id, agents[v.id] ?? v.agent ?? ""), "Agent assigned & visit confirmed")}>
                {v.agent ? "Update" : "Assign & confirm"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <datalist id="agents">
        {AGENTS.map((a) => (
          <option key={a} value={a} />
        ))}
      </datalist>
    </div>
  );
}
