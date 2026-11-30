"use client";

import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import { useEffect, useRef, useState } from "react";

export interface DemoScene {
  id: string;
  label: string;
  url: string;
  hotspots: { to: string; yaw: number; pitch: number }[];
}

function hotspotHtml(label: string) {
  return `<div style="display:flex;align-items:center;gap:6px;padding:7px 12px 7px 8px;border-radius:999px;background:rgba(255,255,255,.92);color:#0e0e10;font:600 12px var(--font-figtree),system-ui;box-shadow:0 10px 28px rgba(0,0,0,.25);cursor:pointer;white-space:nowrap">
    <span style="display:grid;place-items:center;width:20px;height:20px;border-radius:999px;background:#c2562f;color:#fff;font-size:12px">→</span>${label}</div>`;
}

/**
 * Live, draggable 360° viewer. Controlled by `active` (scene id); hotspots call `onNavigate`.
 * Slowly auto-rotates until the user drags.
 */
export default function PanoDemo({ scenes, active, onNavigate, autoRotate = true }: { scenes: DemoScene[]; active: string; onNavigate: (id: string) => void; autoRotate?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const markers = useRef<MarkersPlugin | null>(null);
  const current = useRef<string>(active);
  const interacted = useRef(false);
  const navRef = useRef(onNavigate);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    navRef.current = onNavigate;
  }, [onNavigate]);

  const sceneById = (id: string) => scenes.find((s) => s.id === id) ?? scenes[0]!;

  const placeMarkers = (id: string) => {
    const s = sceneById(id);
    markers.current?.setMarkers(
      s.hotspots.map((h) => ({
        id: `go-${h.to}`,
        position: { yaw: h.yaw, pitch: h.pitch },
        html: hotspotHtml(sceneById(h.to).label),
        anchor: "center center",
        data: { to: h.to },
      })),
    );
  };

  useEffect(() => {
    if (!el.current) return;
    function init() {
      if (!el.current) return;
      const first = sceneById(current.current);
      const v = new Viewer({
        container: el.current,
        panorama: first.url,
        navbar: false,
        defaultZoomLvl: 10,
        mousewheel: false,
        touchmoveTwoFingers: true,
        plugins: [[MarkersPlugin, {}]],
      });
      viewer.current = v;
      markers.current = v.getPlugin(MarkersPlugin) as MarkersPlugin;
      v.addEventListener("ready", () => {
        setReady(true);
        placeMarkers(first.id);
      }, { once: true });
      markers.current.addEventListener("select-marker", (e) => {
        const to = (e.marker.data as { to?: string } | undefined)?.to;
        if (to) navRef.current(to);
      });
      const stop = () => (interacted.current = true);
      el.current.addEventListener("pointerdown", stop);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let raf = 0;
      let last = performance.now();
      const tick = (t: number) => {
        const dt = (t - last) / 1000;
        last = t;
        if (autoRotate && !reduce && !interacted.current && viewer.current) {
          const pos = viewer.current.getPosition();
          viewer.current.rotate({ yaw: pos.yaw + dt * 0.08, pitch: pos.pitch });
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      const node = el.current;
      return () => {
        cancelAnimationFrame(raf);
        node.removeEventListener("pointerdown", stop);
        v.destroy();
        viewer.current = null;
        setReady(false);
      };
    }

    // Defer creation one tick: React StrictMode mounts twice, and an aborted first load would
    // otherwise poison three.js's de-duplicated FileLoader request for the same URL.
    let cleanup: (() => void) | undefined;
    const t = setTimeout(() => {
      cleanup = init();
    }, 0);
    return () => {
      clearTimeout(t);
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!viewer.current || !ready || active === current.current) return;
    current.current = active;
    const s = sceneById(active);
    markers.current?.clearMarkers();
    viewer.current
      .setPanorama(s.url, { transition: { speed: 900, rotation: false, effect: "fade" }, showLoader: false })
      .then(() => placeMarkers(s.id))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ready]);

  return (
    <div className="relative h-full w-full">
      <div ref={el} className="absolute inset-0" />
      {!ready && <div className="absolute inset-0 animate-pulse bg-night-2" />}
    </div>
  );
}
