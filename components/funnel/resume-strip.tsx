"use client";

import { motion } from "motion/react";
import { ArrowRight, Heart, History } from "lucide-react";
import Link from "next/link";
import { useMounted } from "@/lib/hooks";
import { useFunnel } from "@/lib/stores/funnel";
import { priceLabel } from "@/lib/utils";

/** Returning visitors land back on their own trail instead of starting over. Renders nothing for first-timers. */
export function ResumeStrip() {
  const mounted = useMounted();
  const { recent, guestSaved, authed, openAuth } = useFunnel();
  if (!mounted || (!recent.length && !guestSaved.length)) return null;
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="border-b border-line bg-sand/60" aria-label="Pick up where you left off">
      <div className="container-x py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold">
            <History className="h-4 w-4 text-terra" /> Pick up where you left off
          </p>
          {!authed && guestSaved.length > 0 && (
            <button onClick={() => openAuth("shortlist")} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-medium ring-1 ring-line hover:ring-ink/30">
              <Heart className="h-4 w-4 fill-terra text-terra" /> {guestSaved.length} saved on this device · keep them <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {recent.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 md:-mx-8 md:px-8">
            {recent.map((r) => (
              <Link key={r.id} href={`/property/${r.slug}`} className="group flex w-[260px] shrink-0 items-center gap-3 rounded-[12px] bg-white p-2 pr-3 ring-1 ring-line transition hover:ring-ink/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.photo.replace("w=1600", "w=300")} alt="" className="h-14 w-14 shrink-0 rounded-[8px] object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium group-hover:underline">{r.title}</span>
                  <span className="block truncate text-xs text-muted">{r.locality?.name} · {priceLabel(r)}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}
