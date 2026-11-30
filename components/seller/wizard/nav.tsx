"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Sticky footer with Back / Save draft / Next for every wizard step. */
export function WizardNav({ id, step, onSave, pending, nextLabel, error, saved }: { id: string; step: number; onSave: (advance: boolean) => void; pending: boolean; nextLabel?: string; error?: string | null; saved?: boolean }) {
  return (
    <div className="mt-8">
      {error && <p className="mb-3 rounded-[10px] bg-danger-50 px-4 py-3 text-sm text-danger">{error}</p>}
      <div className="flex items-center justify-between gap-3 rounded-[16px] border border-line bg-white p-3">
        {step > 1 ? (
          <Link href={`/sell/new/${id}/${step - 1}`} className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          <span className={cn("hidden text-xs text-cubbon transition-opacity sm:inline", saved ? "opacity-100" : "opacity-0")}>
            <Check className="mr-1 inline h-3.5 w-3.5" />
            Saved
          </span>
          <Button variant="outline" disabled={pending} onClick={() => onSave(false)}>
            Save draft
          </Button>
          <Button disabled={pending} onClick={() => onSave(true)}>
            {pending ? "Saving…" : (nextLabel ?? "Save & continue")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function StepCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-line bg-white p-6 md:p-8">
      <h2 className="display text-4xl">{title}</h2>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      <div className="mt-7">{children}</div>
    </section>
  );
}
