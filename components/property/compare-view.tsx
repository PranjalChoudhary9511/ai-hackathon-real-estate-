"use client";

import { BadgeCheck, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Switch } from "@/components/ui/primitives";
import type { ListingCard } from "@/lib/data/properties";
import { formatMetric, METRIC_DEFINITIONS, METRIC_GROUPS, metricTone } from "@/lib/metrics/definitions";
import { useCompare } from "@/lib/stores/compare";
import type { Property, PropertyMetric } from "@/lib/types";
import { cn, priceLabel } from "@/lib/utils";

type Row = { card: ListingCard; property: Property; metrics: Record<string, PropertyMetric> };

export function CompareView({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const { items, remove } = useCompare();
  const [diffOnly, setDiffOnly] = useState(false);
  // keep the URL in sync with the tray
  useEffect(() => {
    const ids = items.map((i) => i.id).join(",");
    if (items.length && ids !== rows.map((r) => r.card.id).join(",")) router.replace(`/compare?ids=${ids}`);
  }, [items, rows, router]);

  const basics = useMemo(
    () => [
      { label: "Price", get: (r: Row) => r.property.price, fmt: (r: Row) => priceLabel(r.property), better: "lower" as const },
      { label: "Area", get: (r: Row) => r.property.area_sqft, fmt: (r: Row) => `${r.property.area_sqft.toLocaleString("en-IN")} sq ft`, better: "higher" as const },
      { label: "Price / sq ft", get: (r: Row) => (r.property.intent === "sale" ? r.property.price / r.property.area_sqft : r.property.price / r.property.area_sqft), fmt: (r: Row) => `₹${Math.round(r.property.price / r.property.area_sqft).toLocaleString("en-IN")}`, better: "lower" as const },
      { label: "BHK / seats", get: (r: Row) => r.property.bhk || r.property.seats || 0, fmt: (r: Row) => (r.property.seats ? `${r.property.seats} seats` : `${r.property.bhk} BHK`), better: "higher" as const },
      { label: "Deposit", get: (r: Row) => r.property.deposit_months, fmt: (r: Row) => `${r.property.deposit_months} months`, better: "lower" as const },
      { label: "Locality", get: () => 0, fmt: (r: Row) => r.card.locality.name },
      { label: "Furnishing", get: () => 0, fmt: (r: Row) => r.property.furnishing },
    ],
    [],
  );

  const best = (vals: (number | null)[], better?: "higher" | "lower") => {
    const nums = vals.filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
    if (!better || nums.length < 2 || new Set(nums).size === 1) return null;
    return better === "higher" ? Math.max(...nums) : Math.min(...nums);
  };

  const cols = `minmax(170px,1.1fr) repeat(${rows.length}, minmax(190px,1fr))`;

  return (
    <div className="overflow-x-auto rounded-[16px] border border-line">
      <div className="min-w-max">
        <div className="sticky top-0 z-10 grid border-b border-line bg-white" style={{ gridTemplateColumns: cols }}>
          <div className="flex items-end p-4">
            <Switch checked={diffOnly} onChange={setDiffOnly} label="Only differences" />
          </div>
          {rows.map((r) => (
            <div key={r.card.id} className="relative border-l border-line p-4">
              <button onClick={() => remove(r.card.id)} className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1 shadow" aria-label="Remove"><X className="h-4 w-4" /></button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.card.photos[0]?.replace("w=1600", "w=600")} alt="" className="aspect-[4/3] w-full rounded-[10px] object-cover" />
              <Link href={`/property/${r.card.slug}`} className="mt-2 line-clamp-2 block font-semibold hover:underline">{r.card.title}</Link>
              <p className="text-sm text-muted">{r.card.locality.name}</p>
            </div>
          ))}
        </div>

        <Group title="Basics" cols={cols}>
          {basics.map((b) => {
            const vals = rows.map((r) => b.get(r));
            const top = best(vals, b.better);
            const texts = rows.map((r) => b.fmt(r));
            if (diffOnly && new Set(texts).size === 1) return null;
            return (
              <Line key={b.label} label={b.label} cols={cols}>
                {rows.map((r, i) => <Cell key={r.card.id} highlight={top !== null && vals[i] === top}>{texts[i]}</Cell>)}
              </Line>
            );
          })}
        </Group>

        {METRIC_GROUPS.map((g) => {
          const defs = METRIC_DEFINITIONS.filter((d) => d.group === g && rows.some((r) => r.metrics[d.key] && r.metrics[d.key]!.value !== null));
          if (!defs.length) return null;
          const lines = defs.map((d) => {
            const raw = rows.map((r) => r.metrics[d.key]?.value ?? null);
            const texts = raw.map((v) => formatMetric(d, v));
            if (diffOnly && new Set(texts).size === 1) return null;
            const nums = raw.map((v) => (typeof v === "number" ? v : null));
            const top = best(nums, d.better);
            return (
              <Line key={d.key} label={d.label} cols={cols}>
                {rows.map((r, i) => {
                  const tone = metricTone(d, raw[i]);
                  return (
                    <Cell key={r.card.id} highlight={top !== null && nums[i] === top} tone={tone}>
                      {texts[i]}
                      {r.metrics[d.key]?.verified && <BadgeCheck className="ml-1 inline h-3.5 w-3.5 text-cubbon" />}
                    </Cell>
                  );
                })}
              </Line>
            );
          });
          if (lines.every((l) => l === null)) return null;
          return <Group key={g} title={g} cols={cols}>{lines}</Group>;
        })}
      </div>
    </div>
  );
}

function Group({ title, children, cols }: { title: string; children: React.ReactNode; cols: string }) {
  return (
    <div>
      <div className="grid bg-sand/80" style={{ gridTemplateColumns: cols }}>
        <p className="col-span-full px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted">{title}</p>
      </div>
      {children}
    </div>
  );
}
function Line({ label, children, cols }: { label: string; children: React.ReactNode; cols: string }) {
  return (
    <div className="grid border-b border-line/70 text-sm hover:bg-sand/40" style={{ gridTemplateColumns: cols }}>
      <div className="px-4 py-2.5 text-ink-2">{label}</div>
      {children}
    </div>
  );
}
function Cell({ children, highlight, tone }: { children: React.ReactNode; highlight?: boolean; tone?: string }) {
  return (
    <div className={cn("border-l border-line/70 px-4 py-2.5 font-medium", highlight && "bg-cubbon-50 text-cubbon", tone === "bad" && !highlight && "text-danger")}>
      {children}
      {highlight && <span className="ml-1.5 rounded-full bg-cubbon px-1.5 py-0.5 text-[10px] font-semibold text-white">Best</span>}
    </div>
  );
}
