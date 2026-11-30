"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { maplibregl, MAP_STYLE, MAP_STYLE_DARK } from "@/lib/maplibre";
import { Building2, Coffee, Dumbbell, GraduationCap, Hospital, Landmark, Moon, Navigation, Pill, ShoppingBasket, Sun, Trees, TrainFront, UtensilsCrossed, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { LOCALITIES } from "@/data/localities";
import type { Poi, PoiCategory } from "@/lib/types";
import { cn, distanceKm, walkMinutes } from "@/lib/utils";

const CATS: { id: PoiCategory; label: string; icon: typeof Coffee; color: string }[] = [
  { id: "metro", label: "Metro", icon: TrainFront, color: "#7b3fbf" },
  { id: "grocery", label: "Groceries", icon: ShoppingBasket, color: "#2e6b52" },
  { id: "school", label: "Schools", icon: GraduationCap, color: "#3b6fd8" },
  { id: "hospital", label: "Hospitals", icon: Hospital, color: "#c62828" },
  { id: "pharmacy", label: "Pharmacy", icon: Pill, color: "#d64c8a" },
  { id: "cafe", label: "Cafés", icon: Coffee, color: "#8a5a2b" },
  { id: "restaurant", label: "Eat", icon: UtensilsCrossed, color: "#c2562f" },
  { id: "gym", label: "Gyms", icon: Dumbbell, color: "#0e0e10" },
  { id: "park", label: "Parks", icon: Trees, color: "#3f8f4f" },
  { id: "atm", label: "ATMs", icon: Landmark, color: "#6b6b73" },
];

function circle(lng: number, lat: number, km: number, steps = 72) {
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    coords.push([lng + (Math.cos(a) * km) / (111.32 * Math.cos((lat * Math.PI) / 180)), lat + (Math.sin(a) * km) / 110.57]);
  }
  return coords;
}

function add3D(map: maplibregl.Map) {
  if (map.getLayer("basera-3d")) return;
  const src = Object.entries(map.getStyle().sources).find(([, s]) => (s as { type: string }).type === "vector")?.[0];
  if (!src) return;
  map.getStyle().layers.forEach((l) => {
    if (l.type === "fill-extrusion") map.removeLayer(l.id);
  });
  map.addLayer({
    id: "basera-3d",
    type: "fill-extrusion",
    source: src,
    "source-layer": "building",
    minzoom: 13,
    paint: {
      "fill-extrusion-color": ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 8], 0, "#e9e4dc", 40, "#d8cfc2", 120, "#c7b9a6"],
      "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
      "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
      "fill-extrusion-opacity": 0.9,
    },
  });
}

export default function NeighborhoodSim({ lat, lng, title, pois }: { lat: number; lng: number; title: string; pois: Poi[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const [active, setActive] = useState<PoiCategory[]>(["metro", "grocery", "hospital", "school", "cafe"]);
  const [night, setNight] = useState(false);
  const [orbit, setOrbit] = useState(true);
  const [dest, setDest] = useState("");
  const orbitRef = useRef(orbit);
  useEffect(() => {
    orbitRef.current = orbit;
  }, [orbit]);

  const enriched = useMemo(() => pois.map((p) => ({ ...p, km: distanceKm({ lat, lng }, p) })).sort((a, b) => a.km - b.km), [pois, lat, lng]);

  // init map
  useEffect(() => {
    if (!el.current) return;
    const m = new maplibregl.Map({ container: el.current, style: night ? MAP_STYLE_DARK : MAP_STYLE, center: [lng, lat], zoom: 14.6, pitch: 62, bearing: -20, attributionControl: { compact: true } });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    const setup = () => {
      add3D(m);
      if (!m.getSource("rings")) {
        m.addSource("rings", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [0.4, 0.8, 1.2].map((km, i) => ({ type: "Feature", properties: { label: `${[5, 10, 15][i]} min walk` }, geometry: { type: "LineString", coordinates: circle(lng, lat, km) } })) },
        });
        m.addLayer({ id: "rings", type: "line", source: "rings", paint: { "line-color": "#c2562f", "line-width": 1.6, "line-dasharray": [2, 2], "line-opacity": 0.8 } });
        m.addLayer({ id: "rings-label", type: "symbol", source: "rings", layout: { "symbol-placement": "line", "text-field": ["get", "label"], "text-size": 11, "text-font": ["Noto Sans Regular"] }, paint: { "text-color": "#c2562f", "text-halo-color": "#fff", "text-halo-width": 1.5 } });
      }
    };
    m.on("style.load", setup);
    const home = document.createElement("div");
    home.innerHTML = `<div style="display:grid;place-items:center;width:44px;height:44px;border-radius:999px;background:#0e0e10;color:#fff;box-shadow:0 10px 28px rgba(0,0,0,.35);border:3px solid #fff"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><path d="M3 11 12 4l9 7"/><path d="M8 20v-5a4 4 0 0 1 8 0v5" stroke="#c2562f"/></svg></div>`;
    new maplibregl.Marker({ element: home }).setLngLat([lng, lat]).setPopup(new maplibregl.Popup({ offset: 24 }).setHTML(`<div style="padding:10px 12px;font:600 13px var(--font-figtree)">${title}</div>`)).addTo(m);

    let raf = 0;
    const spin = () => {
      if (orbitRef.current && !m.isMoving()) m.setBearing(m.getBearing() + 0.06);
      raf = requestAnimationFrame(spin);
    };
    m.once("load", () => {
      raf = requestAnimationFrame(spin);
    });
    const stop = () => setOrbit(false);
    m.on("dragstart", stop);
    return () => {
      cancelAnimationFrame(raf);
      m.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  // style toggle
  useEffect(() => {
    map.current?.setStyle(night ? MAP_STYLE_DARK : MAP_STYLE);
  }, [night]);

  // POI markers
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];
    for (const p of enriched) {
      if (!active.includes(p.category)) continue;
      const cat = CATS.find((c) => c.id === p.category)!;
      const dot = document.createElement("button");
      dot.style.cssText = `width:14px;height:14px;border-radius:999px;background:${cat.color};border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer`;
      dot.title = p.name;
      const mk = new maplibregl.Marker({ element: dot })
        .setLngLat([p.lng, p.lat])
        .setPopup(new maplibregl.Popup({ offset: 12, closeButton: false }).setHTML(`<div style="padding:10px 12px;font:13px var(--font-figtree)"><b>${p.name}</b><br/><span style="color:#6b6b73">${cat.label} · ${p.km.toFixed(1)} km · ${walkMinutes(p.km)} min walk</span></div>`))
        .addTo(m);
      markers.current.push(mk);
    }
  }, [active, enriched]);

  const flyTo = (p: { lat: number; lng: number }) => {
    setOrbit(false);
    map.current?.flyTo({ center: [p.lng, p.lat], zoom: 16.2, pitch: 65, speed: 0.8 });
  };
  const destLoc = LOCALITIES.find((l) => l.slug === dest);
  const destKm = destLoc ? distanceKm({ lat, lng }, destLoc) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[16px] bg-sand md:aspect-[16/10]">
        <div ref={el} style={{ position: "absolute", inset: 0 }} />
        <div className="absolute left-3 top-3 flex gap-2">
          <button onClick={() => setOrbit((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">
            {orbit ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {orbit ? "Pause orbit" : "Orbit"}
          </button>
          <button onClick={() => setNight((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">
            {night ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />} {night ? "Day" : "Night"}
          </button>
          <button onClick={() => { setOrbit(true); map.current?.flyTo({ center: [lng, lat], zoom: 14.6, pitch: 62 }); }} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">
            <Building2 className="h-3.5 w-3.5" /> Home
          </button>
        </div>
        <div className="absolute inset-x-3 bottom-3 flex gap-1.5 overflow-x-auto no-scrollbar">
          {CATS.map((c) => {
            const on = active.includes(c.id);
            const n = enriched.filter((p) => p.category === c.id).length;
            if (!n) return null;
            return (
              <button key={c.id} onClick={() => setActive((a) => (on ? a.filter((x) => x !== c.id) : [...a, c.id]))} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm transition", on ? "bg-ink text-white" : "bg-white/95 text-ink-2")}>
                <span className="h-2 w-2 rounded-full" style={{ background: c.color }} /> {c.label} <span className="opacity-60">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-[16px] border border-line bg-white p-5">
          <h4 className="font-semibold">Closest essentials</h4>
          <ul className="mt-3 divide-y divide-line">
            {CATS.slice(0, 7).map((c) => {
              const p = enriched.find((x) => x.category === c.id);
              if (!p) return null;
              return (
                <li key={c.id}>
                  <button onClick={() => flyTo(p)} className="flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-terra">
                    <c.icon className="h-4 w-4 shrink-0" style={{ color: c.color }} />
                    <span className="flex-1 truncate">{p.name}</span>
                    <span className="text-muted num">{walkMinutes(p.km)} min</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="rounded-[16px] border border-line bg-white p-5">
          <h4 className="flex items-center gap-2 font-semibold"><Navigation className="h-4 w-4 text-terra" /> Commute calculator</h4>
          <select value={dest} onChange={(e) => setDest(e.target.value)} className="mt-3 h-10 w-full rounded-[8px] border border-line bg-white px-3 text-sm">
            <option value="">Where do you go every day?</option>
            {LOCALITIES.map((l) => <option key={l.id} value={l.slug}>{l.name}</option>)}
          </select>
          {destKm !== null && (
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Distance", v: `${destKm.toFixed(1)} km` },
                { label: "Off-peak", v: `${Math.max(6, Math.round(destKm * 2.6))} min` },
                { label: "Peak hour", v: `${Math.max(10, Math.round(destKm * 4.8))} min` },
              ].map((x) => (
                <div key={x.label} className="rounded-[10px] bg-sand p-2.5">
                  <p className="text-[11px] text-muted">{x.label}</p>
                  <p className="font-semibold num">{x.v}</p>
                </div>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] text-muted">Estimates from straight-line distance and typical Bangalore speeds.</p>
        </div>
      </div>
    </div>
  );
}
