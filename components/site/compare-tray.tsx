"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown, Columns3, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAX_COMPARE, useCompare } from "@/lib/stores/compare";
import { useMounted } from "@/lib/hooks";
import { buttonVariants } from "@/components/ui/button";
import { cn, priceLabel } from "@/lib/utils";

export function CompareTray() {
  const { items, open, setOpen, remove, clear } = useCompare();
  const pathname = usePathname();
  const mounted = useMounted();
  if (!mounted || !items.length || pathname.startsWith("/compare")) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <motion.div layout className="pointer-events-auto w-full max-w-3xl overflow-hidden rounded-[16px] border border-line bg-white shadow-[var(--shadow-pop)]">
        <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
          <Columns3 className="h-5 w-5 text-terra" />
          <span className="font-semibold">Compare</span>
          <span className="text-sm text-muted">
            {items.length} of {MAX_COMPARE} selected
          </span>
          <ChevronDown className={cn("ml-auto h-4 w-4 transition", open ? "" : "rotate-180")} />
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
              <div className="flex gap-3 overflow-x-auto px-4 pb-4 no-scrollbar">
                {items.map((i) => (
                  <div key={i.id} className="relative w-40 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.photo} alt="" className="aspect-[4/3] w-full rounded-[10px] object-cover" />
                    <button onClick={() => remove(i.id)} className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1" aria-label="Remove">
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <p className="mt-1.5 line-clamp-1 text-xs font-medium">{i.title}</p>
                    <p className="text-xs text-muted num">{priceLabel(i)}</p>
                  </div>
                ))}
                {Array.from({ length: MAX_COMPARE - items.length }).map((_, k) => (
                  <div key={k} className="grid aspect-[4/3] w-40 shrink-0 place-items-center rounded-[10px] border border-dashed border-line text-xs text-muted">
                    Add a listing
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-line px-4 py-3">
                <button onClick={clear} className="text-sm text-muted hover:text-ink">
                  Clear all
                </button>
                <Link href={`/compare?ids=${items.map((i) => i.id).join(",")}`} className={cn(buttonVariants({ size: "sm" }), items.length < 2 && "pointer-events-none opacity-40")}>
                  Compare side by side <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
