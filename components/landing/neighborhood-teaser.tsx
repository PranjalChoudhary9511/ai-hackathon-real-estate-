"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import maplibregl, { MAP_STYLE } from "@/lib/maplibre";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const CENTER: [number, number] = [77.6245, 12.9352]; // Koramangala

const CATS = [
  { id: "grocery", label: "Groceries", color: "#2e6b52", emoji: "🛒", walk: 4 },
  { id: "cafe", label: "Cafés", color: "#c2562f", emoji: "☕", walk: 3 },
  { id: "school", label: "Schools", color: "#3b6fd8", emoji: "🎒", walk: 9 },
  { id: "hospital", label: "Hospitals", color: "#c62828", emoji: "✚", walk: 12 },
  { id: "gym", label: "Gyms", color: "#e8a317", emoji: "🏋", walk: 6 },
  { id: "park", label: "Parks", color: "#4c9a6a", emoji: "🌳", walk: 5 },
  { id: "metro", label: "Metro", color: "#7c3aed", emoji: "Ⓜ", walk: 14 },
] as const;

type CatId = (typeof CATS)[number]["id"];

function seeded(n: number) {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const POINTS = CATS.flatMap((c, ci) =>
  Array.from({ length: c.id === "metro" ? 1 : 3 }, (_, k) => {
    const a = seeded(ci * 10 + k) * Math.PI * 2;
    const d = 0.002 + seeded(ci * 7 + k * 3) * 0.008;
    return { cat: c.id as CatId, lng: CENTER[0] + Math.cos(a) * d, lat: CENTER[1] + Math.sin(a) * d * 0.9 };
  }),
);

export default function NeighborhoodTeaser() {
  const el = useRef<HTMLDivElement>(null);
  const markers = useRef<{ cat: CatId; m: maplibregl.Marker }[]>([]);
  const [on, setOn] = useState<Set<CatId>>(new Set(["grocery", "cafe", "metro", "park"]));
  const [failed, setFailed] = useState(() => {
    try {
      return !document.createElement("canvas").getContext("webgl2");
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (!el.current) return;
    let map: maplibregl.Map | null = null;
    let raf = 0;
    try {
      map = new maplibregl.Map({
        container: el.current,
        style: MAP_STYLE,
        center: CENTER,
        zoom: 15.6,
        pitch: 60,
        bearing: -20,
        interactive: false,
        attributionControl: { compact: true },
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const m = map;
    m.on("load", () => {
      const layers = m.getStyle().layers ?? [];
      const hasExtrusion = layers.some((l) => l.type === "fill-extrusion");
      if (!hasExtrusion && m.getSource("openmaptiles")) {
        m.addLayer({
          id: "basera-3d",
          type: "fill-extrusion",
          source: "openmaptiles",
          "source-layer": "building",
          minzoom: 14,
          paint: {
            "fill-extrusion-color": "#e6e1d8",
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 10],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.85,
          },
        });
      }
      // the home
      const home = document.createElement("div");
      home.innerHTML = `<div style="position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:999px;background:#0e0e10;color:#fff;font:700 18px system-ui;box-shadow:0 0 0 8px rgba(194,86,47,.25),0 10px 28px rgba(0,0,0,.3)">⌂</div>`;
      new maplibregl.Marker({ element: home }).setLngLat(CENTER).addTo(m);
      markers.current = POINTS.map((p) => {
        const c = CATS.find((x) => x.id === p.cat)!;
        const node = document.createElement("div");
        node.style.transition = "opacity .3s, transform .3s";
        node.innerHTML = `<div style="display:grid;place-items:center;width:30px;height:30px;border-radius:999px;background:${c.color};color:#fff;font-size:14px;border:2px solid #fff;box-shadow:0 6px 16px rgba(0,0,0,.25)">${c.emoji}</div>`;
        return { cat: p.cat, m: new maplibregl.Marker({ element: node }).setLngLat([p.lng, p.lat]).addTo(m) };
      });
      applyVisibility(on);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce) {
        let last = performance.now();
        const spin = (t: number) => {
          m.setBearing(m.getBearing() + ((t - last) / 1000) * 4);
          last = t;
          raf = requestAnimationFrame(spin);
        };
        raf = requestAnimationFrame(spin);
      }
    });
    m.on("error", () => {});
    return () => {
      cancelAnimationFrame(raf);
      m.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyVisibility(set: Set<CatId>) {
    for (const { cat, m } of markers.current) {
      const node = m.getElement();
      const show = set.has(cat);
      node.style.opacity = show ? "1" : "0";
      node.style.pointerEvents = show ? "auto" : "none";
    }
  }
  useEffect(() => applyVisibility(on), [on]);

  return (
    <div className="absolute inset-0">
      {failed ? (
        <div className="grid h-full place-items-center bg-sand text-sm text-muted">Map preview unavailable</div>
      ) : (
        <div ref={el} className="h-full w-full" />
      )}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap gap-1.5">
        {CATS.map((c) => {
          const active = on.has(c.id);
          return (
            <button
              key={c.id}
              onClick={() =>
                setOn((s) => {
                  const n = new Set(s);
                  if (n.has(c.id)) n.delete(c.id);
                  else n.add(c.id);
                  return n;
                })
              }
              className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur transition", active ? "bg-ink text-white" : "bg-white/90 text-ink-2")}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              {c.label}
              {active && <span className="font-normal text-white/70">· {c.walk} min</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
