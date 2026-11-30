"use client";

import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useCompare } from "@/lib/stores/compare";

/** Mobile: keeps the one action that matters in thumb reach, and gets out of the way when the booker is on screen. */
export function MobileCta({ price, note }: { price: string; note: string }) {
  const [show, setShow] = useState(false);
  const comparing = useCompare((s) => s.items.length > 0);
  useEffect(() => {
    const el = document.getElementById("visit");
    const onScroll = () => {
      const past = window.scrollY > 500;
      const r = el?.getBoundingClientRect();
      const bookerVisible = !!r && r.top < window.innerHeight && r.bottom > 0;
      setShow(past && !bookerVisible);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {show && !comparing && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }} className="fixed inset-x-0 bottom-0 z-[55] border-t border-line bg-white/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold num">{price}</p>
              <p className="truncate text-xs text-muted">{note}</p>
            </div>
            <a href="#visit" className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-terra px-5 text-[15px] font-semibold text-white">
              <CalendarCheck2 className="h-4 w-4" /> Book free visit
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
