"use client";

import { Heart } from "lucide-react";
import { useMounted } from "@/lib/hooks";
import { useFunnel } from "@/lib/stores/funnel";
import { cn } from "@/lib/utils";

/** Header pill for signed-out visitors who have saved homes on this device. */
export function GuestShortlist({ solid }: { solid: boolean }) {
  const mounted = useMounted();
  const { guestSaved, openAuth } = useFunnel();
  if (!mounted || !guestSaved.length) return null;
  return (
    <button
      onClick={() => openAuth("shortlist")}
      aria-label={`${guestSaved.length} saved homes`}
      className={cn("relative grid h-10 w-10 place-items-center rounded-full transition", solid ? "hover:bg-sand" : "text-white hover:bg-white/10")}
    >
      <Heart className={cn("h-5 w-5", solid ? "text-ink" : "text-white")} />
      <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-terra px-1 text-[11px] font-semibold text-white">{guestSaved.length}</span>
    </button>
  );
}
