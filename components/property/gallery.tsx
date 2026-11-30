"use client";

import { AnimatePresence, motion } from "motion/react";
import { Camera, ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { PropertyMedia } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Gallery({ media, title }: { media: PropertyMedia[]; title: string }) {
  const photos = media.filter((m) => m.kind === "photo");
  const [open, setOpen] = useState<number | null>(null);
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (open === null) return;
    const on = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", on);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", on);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  if (!photos.length) return null;
  const tiles = photos.slice(0, 5);

  return (
    <>
      <div className="relative grid h-[300px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-[16px] md:h-[460px]">
        {tiles.map((p, i) => (
          <button key={p.id} onClick={() => setOpen(i)} className={cn("group relative overflow-hidden bg-sand", i === 0 ? "col-span-4 row-span-2 md:col-span-2" : "hidden md:block")}>
            <motion.img
              src={p.url.replace("w=1600", i === 0 ? "w=1600" : "w=800")}
              alt={`${title} — ${p.room ?? "photo"}`}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(.2,0,0,1)] group-hover:scale-[1.04]"
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: i * 0.06 }}
            />
            <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold opacity-0 transition group-hover:opacity-100">{p.room}</span>
          </button>
        ))}
        <button onClick={() => setOpen(0)} className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-[8px] border border-ink/10 bg-white px-3.5 py-2 text-sm font-semibold shadow-sm hover:bg-sand">
          <Grid2x2 className="h-4 w-4" /> Show all {photos.length} photos
        </button>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div className="fixed inset-0 z-[95] flex flex-col bg-ink text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-sm text-white/70 num">
                {open + 1} / {photos.length}
              </span>
              <button onClick={() => setOpen(null)} className="rounded-full p-2 hover:bg-white/10" aria-label="Close"><X className="h-6 w-6" /></button>
            </div>
            <div className="relative flex flex-1 items-center justify-center px-4">
              <AnimatePresence mode="wait">
                <motion.img key={photos[open]!.id} src={photos[open]!.url} alt="" className="max-h-[75vh] max-w-full rounded-[8px] object-contain" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} />
              </AnimatePresence>
              <button onClick={() => go(-1)} className="absolute left-4 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Previous"><ChevronLeft className="h-6 w-6" /></button>
              <button onClick={() => go(1)} className="absolute right-4 rounded-full bg-white/10 p-3 hover:bg-white/20" aria-label="Next"><ChevronRight className="h-6 w-6" /></button>
            </div>
            <div className="flex flex-col items-center gap-2 px-5 py-5 text-sm">
              <p className="font-semibold">{photos[open]!.room}</p>
              <p className="flex items-center gap-2 text-white/60">
                <Camera className="h-4 w-4" />
                {photos[open]!.is_representative ? (
                  <span className="rounded-full bg-marigold px-2 py-0.5 text-[11px] font-semibold text-ink">Representative image</span>
                ) : (
                  <span className="rounded-full bg-cubbon px-2 py-0.5 text-[11px] font-semibold text-white">Real photo</span>
                )}
                {photos[open]!.captured_at && <>captured {new Date(photos[open]!.captured_at!).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</>}
              </p>
              <div className="mt-2 flex max-w-full gap-2 overflow-x-auto no-scrollbar">
                {photos.map((p, i) => (
                  <button key={p.id} onClick={() => setOpen(i)} className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-[6px] ring-2", i === open ? "ring-white" : "ring-transparent opacity-60 hover:opacity-100")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url.replace("w=1600", "w=200")} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
