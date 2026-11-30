"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { saveSlotsAction, saveStepAction } from "@/app/actions/seller";
import { Chip, Input, Select } from "@/components/ui/primitives";
import type { Property, VisitSlot } from "@/lib/types";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
type Row = Omit<VisitSlot, "id" | "property_id">;

const PRESETS: { label: string; rows: Row[] }[] = [
  { label: "Weekend mornings", rows: [0, 6].map((d) => ({ weekday: d, start_time: "10:00", end_time: "13:00" })) },
  { label: "Weekday evenings", rows: [1, 2, 3, 4, 5].map((d) => ({ weekday: d, start_time: "18:00", end_time: "20:00" })) },
  { label: "Every day 11–5", rows: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ weekday: d, start_time: "11:00", end_time: "17:00" })) },
];

export function StepSlots({ property, slots }: { property: Property; slots: VisitSlot[] }) {
  const [rows, setRows] = useState<Row[]>(slots.map(({ weekday, start_time, end_time }) => ({ weekday, start_time, end_time })));
  const { pending, error, saved, run, setError } = useStepSave(property.id, 6);
  const update = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const merge = (add: Row[]) => setRows((r) => [...r, ...add.filter((a) => !r.some((x) => x.weekday === a.weekday && x.start_time === a.start_time))]);
  const sorted = [...rows].map((r, i) => ({ r, i })).sort((a, b) => a.r.weekday - b.r.weekday || a.r.start_time.localeCompare(b.r.start_time));

  return (
    <StepCard title="When can people visit?" subtitle="Seekers can only book 30-minute visits inside these windows (Bangalore time). You confirm each one.">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Chip key={p.label} onClick={() => merge(p.rows)}>
            <Plus className="h-3.5 w-3.5" /> {p.label}
          </Chip>
        ))}
      </div>

      <ul className="mt-6 space-y-2">
        {sorted.map(({ r, i }) => (
          <li key={i} className="flex flex-wrap items-center gap-2 rounded-[12px] border border-line p-2.5">
            <Select value={r.weekday} onChange={(e) => update(i, { weekday: Number(e.target.value) })} className="h-10 w-28">
              {DAYS.map((d, k) => (
                <option key={d} value={k}>
                  {d}
                </option>
              ))}
            </Select>
            <Input type="time" step={1800} value={r.start_time} onChange={(e) => update(i, { start_time: e.target.value })} className="h-10 w-32" />
            <span className="text-muted">to</span>
            <Input type="time" step={1800} value={r.end_time} onChange={(e) => update(i, { end_time: e.target.value })} className="h-10 w-32" />
            {r.start_time >= r.end_time && <span className="text-xs text-danger">End must be after start</span>}
            <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label="Remove slot" className="ml-auto grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-sand hover:text-danger">
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => setRows((r) => [...r, { weekday: 6, start_time: "10:00", end_time: "12:00" }])} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-terra hover:underline">
        <Plus className="h-4 w-4" /> Add a window
      </button>

      <div className="mt-8 grid grid-cols-7 gap-1.5 text-center text-[11px]">
        {DAYS.map((d, k) => {
          const day = rows.filter((r) => r.weekday === k);
          return (
            <div key={d} className="rounded-[10px] bg-sand/70 p-2">
              <p className="font-semibold">{d}</p>
              {day.length ? day.map((r, j) => <p key={j} className="mt-1 rounded bg-ink px-1 py-0.5 text-white num">{r.start_time}–{r.end_time}</p>) : <p className="mt-1 text-muted">—</p>}
            </div>
          );
        })}
      </div>

      <WizardNav
        id={property.id}
        step={6}
        pending={pending}
        error={error}
        saved={saved}
        onSave={(advance) => {
          if (rows.some((r) => r.start_time >= r.end_time)) return setError("Fix the time windows marked in red.");
          if (advance && !rows.length) return setError("Open at least one visiting window.");
          run(async () => {
            const r = await saveSlotsAction(property.id, rows);
            if (r.error) return r;
            return saveStepAction(property.id, { wizard_step: Math.max(property.wizard_step, advance ? 7 : 6) });
          }, advance);
        }}
      />
    </StepCard>
  );
}
