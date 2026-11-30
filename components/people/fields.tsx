"use client";

import { motion } from "motion/react";
import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Chip } from "@/components/ui/primitives";
import { LOCALITIES } from "@/data/localities";
import { cn } from "@/lib/utils";

/** Wrapper that flashes when the concierge fills this field. */
export function FieldShell({ label, hint, flash, children, className }: { label: string; hint?: string; flash?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      animate={flash ? { backgroundColor: ["rgba(194,86,47,0.14)", "rgba(194,86,47,0)"] } : {}}
      transition={{ duration: 1.6 }}
      className={cn("-mx-3 rounded-[12px] px-3 py-3", className)}
    >
      <div className="mb-2 flex items-center gap-2">
        <p className="text-[13px] font-semibold text-ink-2">{label}</p>
        {flash && <span className="rounded-full bg-terra-50 px-2 py-0.5 text-[11px] font-semibold text-terra-600">filled by concierge</span>}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </motion.div>
  );
}

export function SingleChips<T extends string>({ options, value, onChange }: { options: readonly (readonly [T, string])[]; value: T | undefined | null; onChange: (v: T | undefined) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, l]) => (
        <Chip key={v} active={value === v} onClick={() => onChange(value === v ? undefined : v)}>
          {value === v && <Check className="h-3.5 w-3.5" />} {l}
        </Chip>
      ))}
    </div>
  );
}

export function MultiChips({ options, value, onChange, max }: { options: string[]; value: string[] | undefined; onChange: (v: string[]) => void; max?: number }) {
  const v = value ?? [];
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = v.includes(o);
        return (
          <Chip key={o} active={on} onClick={() => onChange(on ? v.filter((x) => x !== o) : max && v.length >= max ? v : [...v, o])}>
            {on && <Check className="h-3.5 w-3.5" />} {o}
          </Chip>
        );
      })}
    </div>
  );
}

export function Scale({ value, onChange, left, right }: { value: number | undefined; onChange: (v: number) => void; left: string; right: string }) {
  return (
    <div>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn("h-11 flex-1 rounded-[10px] border text-sm font-semibold transition", value === n ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40")}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}

export function YesNo({ value, onChange, yes = "Yes", no = "No" }: { value: boolean | undefined; onChange: (v: boolean | undefined) => void; yes?: string; no?: string }) {
  return (
    <div className="flex gap-2">
      <Chip active={value === true} onClick={() => onChange(value === true ? undefined : true)}>
        {yes}
      </Chip>
      <Chip active={value === false} onClick={() => onChange(value === false ? undefined : false)}>
        {no}
      </Chip>
    </div>
  );
}

export function LocalityPicker({ value, onChange, max = 6, single }: { value: string[]; onChange: (v: string[]) => void; max?: number; single?: boolean }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (s ? LOCALITIES.filter((l) => l.name.toLowerCase().includes(s) || l.zone.toLowerCase().includes(s)) : LOCALITIES.filter((l) => ["koramangala", "hsr-layout", "indiranagar", "whitefield", "bellandur", "jayanagar", "hebbal", "btm-layout"].includes(l.slug))).filter((l) => !value.includes(l.slug)).slice(0, 8);
  }, [q, value]);
  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {value.map((s) => (
            <span key={s} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[13px] font-medium text-white">
              {LOCALITIES.find((l) => l.slug === s)?.name ?? s}
              <button type="button" onClick={() => onChange(value.filter((x) => x !== s))} aria-label="Remove">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      {(single ? value.length === 0 : value.length < max) && (
        <>
          <div className="flex h-11 items-center gap-2 rounded-[8px] border border-line bg-white px-3 focus-within:border-ink">
            <Search className="h-4 w-4 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Bangalore localities" className="flex-1 bg-transparent text-[15px] outline-none" />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {results.map((l) => (
              <button key={l.slug} type="button" onClick={() => { onChange(single ? [l.slug] : [...value, l.slug]); setQ(""); }} className="rounded-full border border-dashed border-line px-3 py-1.5 text-[13px] text-ink-2 hover:border-ink/40">
                + {l.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
