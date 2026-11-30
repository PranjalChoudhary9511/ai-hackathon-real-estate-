"use client";

import { Compass, ExternalLink, Maximize2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { Poi } from "@/lib/types";
import { cn, distanceKm, walkMinutes } from "@/lib/utils";

const DIRS = [
  { label: "Ahead", h: 0 },
  { label: "Right", h: 90 },
  { label: "Behind", h: 180 },
  { label: "Left", h: 270 },
];

/**
 * Real photographic 360° street view of the listing's exact location: the road, the building,
 * shopfronts, boardings, everything. Drag to look around, click the arrows on the road to walk.
 * Set NEXT_PUBLIC_GOOGLE_MAPS_KEY to use Google's official Embed API; otherwise the keyless embed is used.
 */
export default function StreetView({ lat, lng, title, pois }: { lat: number; lng: number; title: string; pois: Poi[] }) {
  const [heading, setHeading] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;

  const src = key
    ? `https://www.google.com/maps/embed/v1/streetview?key=${key}&location=${lat},${lng}&heading=${heading}&pitch=5&fov=90`
    : `https://maps.google.com/maps?layer=c&cbll=${lat},${lng}&cbp=12,${heading},0,0,5&output=svembed`;

  const near = useMemo(
    () => pois.map((p) => ({ ...p, km: distanceKm({ lat, lng }, p) })).sort((a, b) => a.km - b.km).slice(0, 8),
    [pois, lat, lng],
  );

  return (
    <div className="flex flex-col gap-4">
      <div ref={box} className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-ink md:aspect-[16/10]">
        {!loaded && <div className="absolute inset-0 grid animate-pulse place-items-center text-sm text-white/70">Loading street view…</div>}
        <iframe
          key={src}
          title={`Street view of ${title}`}
          src={src}
          className="absolute inset-0 h-full w-full border-0"
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          onLoad={() => setLoaded(true)}
        />
        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm"><Compass className="h-3.5 w-3.5" /> Look</span>
          {DIRS.map((d) => (
            <button key={d.h} onClick={() => { setLoaded(false); setHeading(d.h); }} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm transition", heading === d.h ? "bg-ink text-white" : "bg-white/95 text-ink-2")}>{d.label}</button>
          ))}
        </div>
        <button onClick={() => box.current?.requestFullscreen?.()} className="absolute right-3 top-3 hidden items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm sm:inline-flex">
          <Maximize2 className="h-3.5 w-3.5" /> Full screen
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
        <p>Real street-level photography of this exact spot. Drag to look 360°, click the arrows on the road to walk down the street, and zoom in to read shop boards.</p>
        <a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 font-semibold text-terra">
          Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {near.length > 0 && (
        <div className="rounded-[16px] border border-line bg-white p-5">
          <h4 className="font-semibold">Within a short walk</h4>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 [&>li]:border-b [&>li]:border-line">
            {near.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="flex-1 truncate">{p.name}<span className="ml-1.5 text-xs capitalize text-muted">{p.category}</span></span>
                <span className="text-muted num">{walkMinutes(p.km)} min</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
