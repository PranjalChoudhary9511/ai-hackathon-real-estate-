"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import "@/lib/maplibre";
import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Marker, NavigationControl, Popup, type MapRef } from "react-map-gl/maplibre";
import Link from "next/link";
import type { ListingCard } from "@/lib/data/properties";
import { cn, formatINR } from "@/lib/utils";

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const BLR = { latitude: 12.9716, longitude: 77.5946, zoom: 10.6 };

function pinLabel(c: ListingCard) {
  if (c.category === "coworking") return `${formatINR(c.price, { compact: true })}/seat`;
  if (c.intent === "sale") return formatINR(c.price, { compact: true });
  return formatINR(c.price, { compact: true });
}

export default function MapView({
  items,
  hovered,
  onHover,
  onSearchArea,
}: {
  items: ListingCard[];
  hovered: string | null;
  onHover: (id: string | null) => void;
  onSearchArea: (bbox: string) => void;
}) {
  const ref = useRef<MapRef>(null);
  const [selected, setSelected] = useState<ListingCard | null>(null);
  const [moved, setMoved] = useState(false);
  const fittedFor = useRef("");

  const key = useMemo(() => items.map((i) => i.id).join(","), [items]);
  useEffect(() => {
    const map = ref.current;
    if (!map || !items.length || fittedFor.current === key) return;
    fittedFor.current = key;
    const lats = items.map((i) => i.lat);
    const lngs = items.map((i) => i.lng);
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: 60, maxZoom: 14, duration: 700 },
    );
    setTimeout(() => setMoved(false), 800);
  }, [key, items]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-sand">
      <Map
        ref={ref}
        initialViewState={BLR}
        mapStyle={MAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        onDragEnd={() => setMoved(true)}
        onZoomEnd={(e) => e.originalEvent && setMoved(true)}
        attributionControl={{ compact: true }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        {items.map((c) => {
          const active = hovered === c.id || selected?.id === c.id;
          return (
            <Marker key={c.id} latitude={c.lat} longitude={c.lng} anchor="bottom" style={{ zIndex: active ? 10 : 1 }}>
              <button
                onMouseEnter={() => onHover(c.id)}
                onMouseLeave={() => onHover(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelected(c);
                }}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[12px] font-semibold shadow-sm transition-all duration-150 num",
                  active ? "scale-110 border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink",
                )}
              >
                {pinLabel(c)}
              </button>
            </Marker>
          );
        })}
        {selected && (
          <Popup latitude={selected.lat} longitude={selected.lng} anchor="top" offset={8} closeButton={false} onClose={() => setSelected(null)} maxWidth="260px">
            <Link href={`/property/${selected.slug}`} className="block w-[240px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selected.photos[0]?.replace("w=1600", "w=600")} alt="" className="aspect-[16/10] w-full object-cover" />
              <div className="p-3">
                <p className="line-clamp-1 text-sm font-semibold">{selected.title}</p>
                <p className="text-xs text-muted">{selected.locality.name}</p>
                <p className="mt-1 text-sm font-semibold num">{pinLabel(selected)}{selected.intent === "rent" && selected.category !== "coworking" ? "/mo" : ""}</p>
              </div>
            </Link>
          </Popup>
        )}
      </Map>
      {moved && (
        <button
          onClick={() => {
            const b = ref.current?.getBounds();
            if (!b) return;
            onSearchArea([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((n) => n.toFixed(4)).join(","));
            setMoved(false);
          }}
          className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-white shadow-[var(--shadow-pop)]"
        >
          Search this area
        </button>
      )}
    </div>
  );
}
