"use client";

import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, ChevronLeft, ChevronRight, Columns3, Heart, Rotate3d, TrainFront } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { toggleFavoriteAction } from "@/app/actions/favorites";
import { Badge } from "@/components/ui/primitives";
import type { ListingCard as Card } from "@/lib/data/properties";
import { useCompare } from "@/lib/stores/compare";
import { useFunnel } from "@/lib/stores/funnel";
import { useMounted } from "@/lib/hooks";
import { CATEGORY_LABEL, cn, daysAgo, priceLabel } from "@/lib/utils";

export function ListingCard({
  card,
  saved = false,
  onHover,
  highlighted,
  compact,
  className,
}: {
  card: Card;
  saved?: boolean;
  onHover?: (id: string | null) => void;
  highlighted?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const [idx, setIdx] = useState(0);
  const [override, setOverride] = useState<boolean | null>(null);
  const [, start] = useTransition();
  const mounted = useMounted();
  const router = useRouter();
  const guestHas = useFunnel((s) => s.guestSaved.some((g) => g.id === card.id));
  const isSaved = override ?? (saved || (mounted && guestHas));
  const compare = useCompare();
  const inCompare = compare.items.some((i) => i.id === card.id);
  const photos = card.photos.length ? card.photos : ["/placeholder.jpg"];
  const commercial = ["office", "coworking", "retail"].includes(card.category);
  const confirmed = daysAgo(card.last_confirmed_at);

  const facts = commercial
    ? [card.seats ? `${card.seats} seats` : null, `${card.area_sqft.toLocaleString("en-IN")} sq ft`, CATEGORY_LABEL[card.category]]
    : card.category === "pg" || card.category === "coliving"
      ? [CATEGORY_LABEL[card.category], `${card.area_sqft} sq ft room`, card.furnishing === "furnished" ? "Furnished" : "Semi"]
      : [`${card.bhk} BHK`, `${card.area_sqft.toLocaleString("en-IN")} sq ft`, card.furnishing === "furnished" ? "Furnished" : card.furnishing === "semi" ? "Semi-furnished" : "Unfurnished"];

  return (
    <motion.article
      layout
      onMouseEnter={() => onHover?.(card.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn("group relative", className)}
    >
      <div className={cn("relative overflow-hidden rounded-[16px] bg-sand transition-shadow", highlighted && "ring-2 ring-ink ring-offset-2")}>
        <Link href={`/property/${card.slug}`} className="block aspect-[4/3]" aria-label={card.title}>
          <AnimatePresence initial={false} mode="popLayout">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              key={photos[idx]}
              src={photos[idx]!.replace("w=1600", "w=900")}
              alt={card.title}
              loading="lazy"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(.2,0,0,1)] group-hover:scale-[1.04]"
            />
          </AnimatePresence>
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {card.verified && (
            <Badge tone="glass">
              <BadgeCheck className="h-3.5 w-3.5 text-cubbon" /> Verified
            </Badge>
          )}
          {card.scenes > 0 && (
            <Badge tone="glass">
              <Rotate3d className="h-3.5 w-3.5 text-terra" /> 360°
            </Badge>
          )}
          {card.is_new_project && <Badge tone="amber">New launch</Badge>}
        </div>
        <button
          aria-label={isSaved ? "Remove from saved" : "Save"}
          onClick={(e) => {
            e.preventDefault();
            const f = useFunnel.getState();
            // Signed out: save on this device right away (no wall), then offer an account to keep it.
            if (!f.authed) {
              const added = f.toggleGuest({ id: card.id, slug: card.slug, title: card.title, photo: photos[0]!, price: card.price, intent: card.intent, category: card.category, bhk: card.bhk, locality: { slug: card.locality.slug, name: card.locality.name } });
              setOverride(null);
              if (!added) return void toast("Removed from your shortlist");
              const n = useFunnel.getState().guestSaved.length;
              // Second save is the moment a shortlist becomes worth keeping — ask once, gently.
              if (n === 2 && useFunnel.getState().claimNudge("auth_shortlist", 3)) return useFunnel.getState().openAuth("shortlist");
              toast.success("Saved to your shortlist", { description: "Kept on this device. Sign up free to keep it everywhere.", action: { label: "Keep it", onClick: () => useFunnel.getState().openAuth("save") } });
              return;
            }
            const next = !isSaved;
            setOverride(next);
            start(async () => {
              const r = await toggleFavoriteAction(card.id);
              if (r.needsLogin) {
                setOverride(null);
                useFunnel.getState().setAuthed(false);
                useFunnel.getState().openAuth("save");
              } else toast.success(r.saved ? "Saved to your shortlist" : "Removed from shortlist", r.saved ? { action: { label: "View", onClick: () => router.push("/dashboard/saved") } } : undefined);
            });
          }}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 backdrop-blur transition hover:scale-105"
        >
          <Heart className={cn("h-[18px] w-[18px]", isSaved ? "fill-terra text-terra" : "text-ink")} />
        </button>
        {photos.length > 1 && (
          <>
            <button aria-label="Previous photo" onClick={() => setIdx((i) => (i - 1 + photos.length) % photos.length)} className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 transition group-hover:opacity-100">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button aria-label="Next photo" onClick={() => setIdx((i) => (i + 1) % photos.length)} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 transition group-hover:opacity-100">
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
              {photos.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full bg-white transition-all", i === idx ? "w-4" : "w-1.5 opacity-60")} />
              ))}
            </div>
          </>
        )}
      </div>

      <div className={cn("pt-3", compact && "pt-2.5")}>
        <div className="flex items-start justify-between gap-3">
          <Link href={`/property/${card.slug}`} className="line-clamp-1 text-[17px] font-semibold leading-snug hover:underline">
            {card.title}
          </Link>
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
          {card.locality.name}
          {card.metro_walk_min !== null && card.metro_walk_min <= 25 && (
            <>
              <span>·</span>
              <TrainFront className="h-3.5 w-3.5" /> {card.metro_walk_min} min to metro
            </>
          )}
        </p>
        <p className="mt-1 text-sm text-ink-2">{facts.filter(Boolean).join(" · ")}</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[17px] font-semibold num">
            {priceLabel(card)}
            {card.intent === "rent" && !commercial && card.deposit_months > 0 && <span className="ml-1.5 text-xs font-normal text-muted">{card.deposit_months} mo deposit</span>}
          </p>
          <button
            onClick={() => compare.toggle({ id: card.id, slug: card.slug, title: card.title, photo: photos[0]!, price: card.price, intent: card.intent, category: card.category })}
            className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition", inCompare ? "bg-ink text-white" : "text-muted hover:bg-sand hover:text-ink")}
          >
            <Columns3 className="h-3.5 w-3.5" /> {inCompare ? "Comparing" : "Compare"}
          </button>
        </div>
        {confirmed !== null && !compact && (
          <p className={cn("mt-1.5 text-xs", confirmed <= 3 ? "text-cubbon" : "text-muted")}>
            ● Owner confirmed available {confirmed === 0 ? "today" : `${confirmed}d ago`}
          </p>
        )}
      </div>
    </motion.article>
  );
}
