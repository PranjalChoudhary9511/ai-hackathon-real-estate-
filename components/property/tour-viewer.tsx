"use client";

import "@photo-sphere-viewer/core/index.css";
import "@photo-sphere-viewer/markers-plugin/index.css";
import "@photo-sphere-viewer/virtual-tour-plugin/index.css";
import { Viewer } from "@photo-sphere-viewer/core";
import { MarkersPlugin } from "@photo-sphere-viewer/markers-plugin";
import { VirtualTourPlugin } from "@photo-sphere-viewer/virtual-tour-plugin";
import { useEffect, useRef } from "react";
import type { TourScene } from "@/lib/types";

/** Room-to-room 360° tour. Controlled by `sceneId`; reports navigation through `onSceneChange`. */
export default function TourViewer({ scenes, sceneId, onSceneChange, autorotate = true }: { scenes: TourScene[]; sceneId: string; onSceneChange: (id: string) => void; autorotate?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const tour = useRef<VirtualTourPlugin | null>(null);
  const current = useRef(sceneId);
  const cb = useRef(onSceneChange);
  useEffect(() => {
    cb.current = onSceneChange;
  });

  useEffect(() => {
    const node = el.current;
    if (!node || !scenes.length) return;
    let v: Viewer | null = null;
    let spinning = false;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      spinning = false;
      if (idle) clearTimeout(idle);
      idle = setTimeout(spin, 6000);
    };
    const spin = () => {
      if (!autorotate || spinning || !v) return;
      spinning = true;
      const step = () => {
        if (!spinning || !v) return;
        const pos = v.getPosition();
        v.rotate({ yaw: pos.yaw + 0.0016, pitch: pos.pitch });
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    // Deferred so React's dev double-mount never tears down a half-loaded viewer.
    const boot = setTimeout(() => {
      v = new Viewer({
        container: node,
        loadingTxt: "Loading 360°…",
        defaultZoomLvl: 20,
        mousewheel: false,
        touchmoveTwoFingers: true,
        navbar: ["zoom", "move", "caption", "fullscreen"],
        plugins: [
          MarkersPlugin,
          [
            VirtualTourPlugin,
            {
              positionMode: "manual",
              renderMode: "3d",
              preload: true,
              transitionOptions: { showLoader: false, speed: "20rpm", effect: "fade", rotation: true },
              startNodeId: current.current,
              nodes: scenes.map((s) => ({
                id: s.id,
                panorama: s.pano_url,
                thumbnail: s.thumb_url,
                name: s.room,
                caption: `${s.room}${s.captured_at ? ` · captured ${new Date(s.captured_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}`,
                links: s.links.map((l) => ({ nodeId: l.to, position: { yaw: l.yaw, pitch: l.pitch } })),
              })),
            },
          ],
        ],
      });
      viewer.current = v;
      const t = v.getPlugin<VirtualTourPlugin>(VirtualTourPlugin);
      tour.current = t;
      t.addEventListener("node-changed", (e) => {
        const id = (e as unknown as { node: { id: string } }).node.id;
        current.current = id;
        cb.current(id);
      });
      v.addEventListener("ready", () => setTimeout(spin, 800), { once: true });
    }, 0);

    node.addEventListener("pointerdown", stop);
    node.addEventListener("wheel", stop, { passive: true });
    return () => {
      clearTimeout(boot);
      spinning = false;
      if (idle) clearTimeout(idle);
      node.removeEventListener("pointerdown", stop);
      node.removeEventListener("wheel", stop);
      v?.destroy();
      viewer.current = null;
      tour.current = null;
    };
  }, [scenes, autorotate]);

  useEffect(() => {
    if (tour.current && sceneId && sceneId !== current.current) {
      current.current = sceneId;
      tour.current.setCurrentNode(sceneId).catch(() => {});
    } else {
      current.current = sceneId;
    }
  }, [sceneId]);

  return <div ref={el} className="h-full w-full" />;
}
