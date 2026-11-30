"use client";

import { Map as MapIcon, Footprints } from "lucide-react";
import { useState } from "react";
import type { Poi } from "@/lib/types";
import { cn } from "@/lib/utils";
import NeighborhoodSim from "./neighborhood-sim";
import Street360 from "./street-360";

/** Street-level 360° walk-through (default) plus the live 3D map for exact roads and commute maths. */
export default function NeighborhoodExplorer(props: { lat: number; lng: number; title: string; pois: Poi[]; localityName: string }) {
  const [tab, setTab] = useState<"street" | "map">("street");
  return (
    <div>
      <div className="mb-4 inline-flex rounded-full border border-line bg-white p-1 text-sm font-semibold">
        {([["street", "Street 360°", Footprints], ["map", "Map & commute", MapIcon]] as const).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)} className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition", tab === id ? "bg-ink text-white" : "text-ink-2")}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "street" ? <Street360 {...props} /> : <NeighborhoodSim lat={props.lat} lng={props.lng} title={props.title} pois={props.pois} />}
    </div>
  );
}
