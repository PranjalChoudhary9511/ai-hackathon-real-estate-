"use client";

import { AnimatePresence, motion } from "motion/react";
import * as Icons from "lucide-react";
import { BadgeCheck, CircleSlash, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/primitives";
import { formatMetric, GROUP_ICON, metricsFor, metricTone } from "@/lib/metrics/definitions";
import type { PropertyMetric } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MetricsMatrix({ category, metrics }: { category: string; metrics: Record<string, PropertyMetric> }) {
  const defs = useMemo(() => metricsFor(category), [category]);
  const groups = useMemo(() => [...new Set(defs.map((d) => d.group))], [defs]);
  const [group, setGroup] = useState<string>("All");
  const [q, setQ] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);

  // Only facts that were actually shared can be verified (never "102% of shared data").
  const verifiedCount = defs.filter((d) => metrics[d.key]?.verified && metrics[d.key]!.value !== null).length;
  const shared = defs.filter((d) => metrics[d.key] && metrics[d.key]!.value !== null).length;
  const notAvailable = defs.filter((d) => d.type === "bool" && metrics[d.key]?.value === false && metricTone(d, false) === "bad");

  const visible = defs.filter(
    (d) =>
      (group === "All" || d.group === group) &&
      (!q || d.label.toLowerCase().includes(q.toLowerCase()) || d.group.toLowerCase().includes(q.toLowerCase())) &&
      (!onlyVerified || metrics[d.key]?.verified),
  );

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Data points on this listing" value={`${shared}`} sub={`of ${defs.length} we track`} />
        <Stat label="Verified on-site by Every Space" value={`${verifiedCount}`} sub={`${Math.round((verifiedCount / Math.max(1, shared)) * 100)}% of shared data`} tone="green" />
        <Stat label="Not available here" value={`${notAvailable.length}`} sub="shown honestly, not hidden" tone="red" />
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search water, lifts, curfew…" className="h-10 pl-9" />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {["All", ...groups].map((g) => (
            <button key={g} onClick={() => setGroup(g)} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium transition", group === g ? "border-ink bg-ink text-white" : "border-line text-ink-2 hover:border-ink/40")}>
              {g}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 whitespace-nowrap text-sm text-ink-2 md:ml-auto">
          <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} className="accent-ink" /> Verified only
        </label>
      </div>

      <div className="mt-6 grid gap-x-10 md:grid-cols-2">
        {(group === "All" ? groups : [group]).map((g) => {
          const rows = visible.filter((d) => d.group === g);
          if (!rows.length) return null;
          const Icon = (Icons as unknown as Record<string, Icons.LucideIcon>)[GROUP_ICON[g] ?? "Circle"] ?? Icons.Circle;
          return (
            <section key={g} className="mb-8 break-inside-avoid">
              <h4 className="mb-2 flex items-center gap-2 border-b border-line pb-2 text-sm font-semibold">
                <Icon className="h-4 w-4 text-terra" /> {g}
              </h4>
              <AnimatePresence initial={false}>
                {rows.map((d) => {
                  const m = metrics[d.key];
                  const tone = metricTone(d, m?.value);
                  return (
                    <motion.div key={d.key} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-between gap-3 border-b border-line/60 py-2.5 text-sm">
                      <span className="text-ink-2">{d.label}</span>
                      <span className="flex items-center gap-1.5 text-right font-medium">
                        <span className={cn(tone === "good" && "text-cubbon", tone === "bad" && "text-danger", (!m || m.value === null) && "font-normal text-muted")}>{formatMetric(d, m?.value)}</span>
                        {m?.verified ? (
                          <BadgeCheck className="h-4 w-4 text-cubbon" aria-label="Verified by Every Space" />
                        ) : m && m.value !== null ? (
                          <span className="rounded bg-sand px-1 text-[10px] font-semibold uppercase text-muted" title="Shared by owner, not yet verified">owner</span>
                        ) : null}
                      </span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </section>
          );
        })}
      </div>

      {notAvailable.length > 0 && group === "All" && !q && (
        <div className="rounded-[16px] border border-danger/15 bg-danger-50/50 p-5">
          <p className="flex items-center gap-2 font-semibold"><CircleSlash className="h-4 w-4 text-danger" /> Not available at this property</p>
          <p className="mt-1 text-sm text-muted">Other portals hide these. We think you should know before you visit.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {notAvailable.map((d) => <span key={d.key} className="rounded-full bg-white px-3 py-1 text-[13px] text-ink-2 ring-1 ring-danger/15">{d.label}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "green" | "red" }) {
  return (
    <div className="rounded-[16px] border border-line bg-white p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={cn("mt-1 text-4xl font-semibold num", tone === "green" && "text-cubbon", tone === "red" && "text-danger")}>{value}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  );
}
