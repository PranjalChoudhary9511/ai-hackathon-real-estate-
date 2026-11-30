"use client";

import { Maximize2, Rotate3d } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { FloorPlan as Plan, TourScene } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FloorPlan } from "./floor-plan";

const TourViewer = dynamic(() => import("./tour-viewer"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center bg-night text-white/70">
      <span className="flex items-center gap-2 text-sm"><Rotate3d className="h-5 w-5 animate-spin" /> Loading 360° tour…</span>
    </div>
  ),
});

export function TourSection({ scenes, plan }: { scenes: TourScene[]; plan: Plan | null }) {
  const [sceneId, setSceneId] = useState(scenes[0]?.id ?? "");
  const [full, setFull] = useState(false);
  if (!scenes.length) return <p className="text-muted">The owner hasn&apos;t added a 360° tour yet.</p>;
  const current = scenes.find((s) => s.id === sceneId);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        <div className={cn("relative overflow-hidden rounded-[16px] bg-night", full ? "fixed inset-0 z-[90] rounded-none" : "aspect-[16/10]")}>
          <TourViewer scenes={scenes} sceneId={sceneId} onSceneChange={setSceneId} />
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-ink/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <Rotate3d className="h-3.5 w-3.5 text-terra" /> {current?.room} · drag to look around
          </div>
          <button onClick={() => setFull((v) => !v)} className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-ink backdrop-blur hover:bg-white" aria-label={full ? "Exit full screen" : "Full screen"}>
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {scenes.map((s) => (
            <button key={s.id} onClick={() => setSceneId(s.id)} className={cn("group relative h-20 w-32 shrink-0 overflow-hidden rounded-[10px] ring-2 ring-offset-2 transition", s.id === sceneId ? "ring-ink" : "ring-transparent hover:ring-line")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.thumb_url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-semibold text-white">{s.room}</span>
            </button>
          ))}
        </div>
      </div>
      {plan && (
        <div className="rounded-[16px] border border-line bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">Floor plan</h3>
            <span className="text-xs text-muted">Synced with the tour</span>
          </div>
          <FloorPlan plan={plan} activeSceneId={sceneId} onRoom={(r) => r.scene_id && setSceneId(r.scene_id)} />
        </div>
      )}
    </div>
  );
}
