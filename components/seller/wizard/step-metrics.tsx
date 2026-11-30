"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { saveMetricsAction, saveStepAction } from "@/app/actions/seller";
import { Input, Select } from "@/components/ui/primitives";
import { METRIC_GROUPS } from "@/lib/metrics/definitions";
import type { MetricDefinition, Property, PropertyMetric } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

type V = PropertyMetric["value"];

export function StepMetrics({ property, defs, values, defaults, locality }: { property: Property; defs: MetricDefinition[]; values: Record<string, V>; defaults: Record<string, V>; locality: string }) {
  const [vals, setVals] = useState<Record<string, V>>(values);
  const [open, setOpen] = useState<string | null>(METRIC_GROUPS[0]!);
  const [q, setQ] = useState("");
  const { pending, error, saved, run } = useStepSave(property.id, 4);
  const answered = (v: V) => v !== null && v !== undefined && v !== "";
  const filled = defs.filter((d) => answered(vals[d.key])).length;
  const groups = useMemo(() => METRIC_GROUPS.map((g) => ({ g, items: defs.filter((d) => d.group === g && (!q || d.label.toLowerCase().includes(q.toLowerCase()))) })).filter((x) => x.items.length), [defs, q]);

  const prefill = () => {
    let n = 0;
    setVals((cur) => {
      const next = { ...cur };
      for (const [k, v] of Object.entries(defaults)) if (!answered(next[k]) && v !== null && defs.some((d) => d.key === k)) { next[k] = v; n++; }
      return next;
    });
    setTimeout(() => toast.success(`Prefilled ${n || "a few"} answers from ${locality} data — please check them`), 0);
  };

  return (
    <StepCard title="The honest details" subtitle="Answer what you know. Buyers see ‘Not shared’ for blanks — and our team verifies the rest.">
      <div className="flex flex-col gap-3 rounded-[14px] bg-sand/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold num">
            {filled} of {defs.length} answered
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-cubbon transition-all" style={{ width: `${(filled / defs.length) * 100}%` }} />
          </div>
        </div>
        <button type="button" onClick={prefill} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm hover:bg-terra-50">
          <Sparkles className="h-4 w-4 text-terra" /> Prefill from {locality}
        </button>
      </div>
      <Input className="mt-4" placeholder="Search metrics (e.g. water, pets, lift)…" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="mt-4 divide-y divide-line overflow-hidden rounded-[14px] border border-line">
        {groups.map(({ g, items }) => {
          const isOpen = open === g || !!q;
          const done = items.filter((d) => answered(vals[d.key])).length;
          return (
            <div key={g}>
              <button type="button" onClick={() => setOpen(isOpen && !q ? null : g)} className="flex w-full items-center justify-between px-4 py-3.5 text-left hover:bg-sand/50">
                <span className="font-semibold">{g}</span>
                <span className="flex items-center gap-3 text-xs text-muted num">
                  {done}/{items.length}
                  <ChevronDown className={cn("h-4 w-4 transition", isOpen && "rotate-180")} />
                </span>
              </button>
              {isOpen && (
                <div className="grid gap-x-6 gap-y-4 bg-white px-4 pb-5 pt-1 sm:grid-cols-2">
                  {items.map((d) => (
                    <MetricInput key={d.key} def={d} value={vals[d.key] ?? null} onChange={(v) => setVals((x) => ({ ...x, [d.key]: v }))} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <WizardNav
        id={property.id}
        step={4}
        pending={pending}
        error={error}
        saved={saved}
        onSave={(advance) =>
          run(async () => {
            const r = await saveMetricsAction(property.id, vals);
            if (r.error) return r;
            return saveStepAction(property.id, { wizard_step: Math.max(property.wizard_step, advance ? 5 : 4) });
          }, advance)
        }
      />
    </StepCard>
  );
}

function MetricInput({ def, value, onChange }: { def: MetricDefinition; value: V; onChange: (v: V) => void }) {
  const label = (
    <span className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-ink-2">
      {def.label}
      {def.unit && <span className="text-xs font-normal text-muted">{def.unit}</span>}
    </span>
  );
  if (def.type === "bool")
    return (
      <div>
        {label}
        <div className="inline-flex rounded-full bg-sand p-1">
          {[
            [true, "Yes"],
            [false, "No"],
            [null, "Skip"],
          ].map(([v, l]) => (
            <button key={String(l)} type="button" onClick={() => onChange(v as V)} className={cn("rounded-full px-3.5 py-1 text-sm font-medium transition", value === v ? (v === null ? "bg-white text-ink shadow-sm" : v ? "bg-cubbon text-white" : "bg-ink text-white") : "text-muted hover:text-ink")}>
              {l as string}
            </button>
          ))}
        </div>
      </div>
    );
  if (def.type === "enum")
    return (
      <label className="block">
        {label}
        <Select value={value === null ? "" : String(value)} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">Not shared</option>
          {def.options?.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </Select>
      </label>
    );
  if (def.type === "rating")
    return (
      <div>
        {label}
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => onChange(value === n ? null : n)} className={cn("h-9 w-9 rounded-full border text-sm font-semibold transition", Number(value) >= n ? "border-ink bg-ink text-white" : "border-line text-muted hover:border-ink/40")}>
              {n}
            </button>
          ))}
        </div>
      </div>
    );
  if (def.type === "text")
    return (
      <label className="block">
        {label}
        <Input value={value === null ? "" : String(value)} onChange={(e) => onChange(e.target.value || null)} placeholder={def.hint} />
      </label>
    );
  return (
    <label className="block">
      {label}
      <Input type="number" min={0} value={value === null ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} className="num" />
    </label>
  );
}
