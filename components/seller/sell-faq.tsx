"use client";

import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const FAQ = [
  ["Is my Aadhaar stored?", "No. We validate it in a DigiLocker-style flow and keep only the last 4 digits and a reference ID. Your ownership document is stored privately and seen only by our verification desk."],
  ["Who can list?", "Only verified owners (or their legally authorised family members). Accounts posting many unrelated listings are flagged — that's how we keep brokers out."],
  ["What does ‘Verified’ mean on my listing?", "Our field team checks the key numbers you enter — water source and hours, power backup, rules, costs — and ticks each one. Unchecked answers are shown as owner-reported."],
  ["Why do listings auto-hide after 14 days?", "Stale ‘already rented’ listings are the #1 complaint about other portals. One tap on ‘Re-confirm available’ keeps yours live."],
  ["Do I need a 360° camera?", "No. Use your phone's panorama / photo-sphere mode, or start with our sample tour and replace rooms as you capture them."],
  ["How do visits work?", "You open weekly time slots. Seekers book only inside them, and you confirm, propose another time or cancel from your dashboard."],
];

export function SellFaq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line border-y border-line">
      {FAQ.map(([q, a], i) => (
        <div key={q}>
          <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-medium" aria-expanded={open === i}>
            {q}
            <Plus className={cn("h-5 w-5 shrink-0 transition-transform", open === i && "rotate-45")} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-5 pr-10 text-[15px] leading-relaxed text-muted">
                {a}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
