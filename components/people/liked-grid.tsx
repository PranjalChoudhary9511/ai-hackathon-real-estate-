"use client";

import { BadgeCheck, Star } from "lucide-react";
import { useState } from "react";
import { PersonDetail, type DetailPerson } from "@/components/people/person-detail";
import { Ring } from "@/components/ui/primitives";
import type { LikedPerson } from "@/lib/data/people";

/** People you swiped right on. Tap a card for their full profile and contact. */
export function LikedGrid({ people }: { people: LikedPerson[] }) {
  const [open, setOpen] = useState<DetailPerson | null>(null);
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {people.map((p) => (
          <button key={p.id} onClick={() => setOpen(p)} className="group overflow-hidden rounded-[16px] border border-line bg-white text-left transition hover:shadow-[var(--shadow-hover)]">
            <div className="relative aspect-[4/3] bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.avatar && <img src={p.avatar} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />}
              {p.match && (
                <div className="absolute right-3 top-3 rounded-full bg-white/95 p-0.5">
                  <Ring value={p.match.score} size={48} stroke={4} />
                </div>
              )}
              {p.superlike && <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-sky text-white"><Star className="h-4 w-4 fill-white" /></span>}
            </div>
            <div className="p-4">
              <p className="flex items-center gap-1.5 font-semibold">
                {p.name} {p.verified && <BadgeCheck className="h-4 w-4 text-cubbon" />}
              </p>
              <p className="mt-0.5 text-xs text-muted">{[p.profile.traits.age, p.profile.traits.company_or_college].filter(Boolean).join(" · ")}</p>
              <p className="mt-2 text-sm font-medium text-terra">View full profile →</p>
            </div>
          </button>
        ))}
      </div>
      <PersonDetail person={open} open={!!open} onClose={() => setOpen(null)} />
    </>
  );
}
