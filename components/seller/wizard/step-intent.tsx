"use client";

import { Briefcase, Building, Building2, BedDouble, Home, Store, Trees, Users } from "lucide-react";
import { useState } from "react";
import { saveStepAction } from "@/app/actions/seller";
import type { Category, Intent, Property } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StepCard, WizardNav } from "./nav";
import { useStepSave } from "./use-save";

const INTENTS: { id: Intent; label: string; body: string }[] = [
  { id: "rent", label: "Rent it out", body: "Monthly rent to tenants" },
  { id: "sale", label: "Sell it", body: "Outright sale to a buyer" },
  { id: "lease", label: "Lease it", body: "Long-term commercial lease" },
];

const CATS: { id: Category; label: string; icon: typeof Home; commercial?: boolean }[] = [
  { id: "apartment", label: "Apartment", icon: Building2 },
  { id: "independent_house", label: "Independent house", icon: Home },
  { id: "villa", label: "Villa", icon: Trees },
  { id: "pg", label: "PG room", icon: BedDouble },
  { id: "coliving", label: "Co-living", icon: Users },
  { id: "office", label: "Office", icon: Building, commercial: true },
  { id: "coworking", label: "Coworking", icon: Briefcase, commercial: true },
  { id: "retail", label: "Retail / shop", icon: Store, commercial: true },
];

export function StepIntent({ property }: { property: Property }) {
  const [intent, setIntent] = useState<Intent>(property.intent);
  const [category, setCategory] = useState<Category>(property.category);
  const { pending, error, saved, run } = useStepSave(property.id, 1);

  return (
    <StepCard title="What are you listing?" subtitle="This decides which questions and metrics we ask next.">
      <p className="mb-3 text-sm font-semibold text-ink-2">I want to</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {INTENTS.map((i) => (
          <button key={i.id} type="button" onClick={() => setIntent(i.id)} className={cn("rounded-[14px] border p-4 text-left transition", intent === i.id ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40")}>
            <p className="font-semibold">{i.label}</p>
            <p className={cn("text-sm", intent === i.id ? "text-white/70" : "text-muted")}>{i.body}</p>
          </button>
        ))}
      </div>
      <p className="mb-3 mt-8 text-sm font-semibold text-ink-2">Property type</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {CATS.map((c) => (
          <button key={c.id} type="button" onClick={() => setCategory(c.id)} className={cn("flex flex-col items-start gap-3 rounded-[14px] border p-4 text-left transition", category === c.id ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/40")}>
            <c.icon className={cn("h-6 w-6", category === c.id ? "text-terra" : "text-ink-2")} />
            <span className="text-sm font-semibold">{c.label}</span>
            {c.commercial && <span className="-mt-2 text-[11px] text-muted">Commercial</span>}
          </button>
        ))}
      </div>
      <WizardNav
        id={property.id}
        step={1}
        pending={pending}
        error={error}
        saved={saved}
        onSave={(advance) =>
          run(() => {
            const commercial = ["office", "coworking", "retail"].includes(category);
            return saveStepAction(property.id, {
              intent: commercial && intent === "rent" && category !== "coworking" ? "lease" : intent,
              category,
              bhk: commercial ? 0 : property.bhk || 2,
              wizard_step: Math.max(property.wizard_step, advance ? 2 : 1),
            });
          }, advance)
        }
      />
    </StepCard>
  );
}
