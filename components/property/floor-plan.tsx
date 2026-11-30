"use client";

import { motion } from "motion/react";
import { useState } from "react";
import type { FloorPlan as Plan, FloorRoom } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILL: Record<FloorRoom["kind"], string> = {
  living: "#f6f3ee",
  bedroom: "#fbede6",
  kitchen: "#fdf4e1",
  bathroom: "#eaf0fc",
  balcony: "#e8f2ed",
  dining: "#f6f3ee",
  utility: "#f1efe9",
  office: "#f6f3ee",
  meeting: "#fbede6",
  lobby: "#eaf0fc",
  foyer: "#f1efe9",
};

/** Interactive SVG floor plan. Clicking a room jumps the 360 tour to that room. */
export function FloorPlan({ plan, activeSceneId, onRoom, compact }: { plan: Plan; activeSceneId?: string; onRoom?: (room: FloorRoom) => void; compact?: boolean }) {
  const [hover, setHover] = useState<FloorRoom | null>(null);
  const scale = 8;
  const W = plan.width * scale;
  const H = plan.height * scale;
  const total = plan.rooms.reduce((s, r) => s + r.area_sqft, 0);
  return (
    <div className="relative">
      <svg viewBox={`-6 -6 ${W + 12} ${H + 12}`} className={cn("w-full", compact ? "max-h-[280px]" : "max-h-[520px]")} role="img" aria-label="Interactive floor plan">
        <rect x={-4} y={-4} width={W + 8} height={H + 8} rx={10} fill="none" stroke="#0e0e10" strokeWidth={6} />
        {plan.rooms.map((r, i) => {
          const active = r.scene_id && r.scene_id === activeSceneId;
          const x = r.x * scale;
          const y = r.y * scale;
          const w = r.w * scale;
          const h = r.h * scale;
          return (
            <motion.g
              key={r.id}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              onMouseEnter={() => setHover(r)}
              onMouseLeave={() => setHover(null)}
              onClick={() => onRoom?.(r)}
              className={cn(onRoom && r.scene_id && "cursor-pointer")}
            >
              <rect x={x} y={y} width={w} height={h} fill={active ? "#c2562f" : hover?.id === r.id ? "#ffffff" : FILL[r.kind]} stroke="#0e0e10" strokeWidth={2.5} style={{ transition: "fill .2s" }} />
              {/* door arc hint */}
              <path d={`M ${x + 10} ${y + h} a 22 22 0 0 1 22 -22`} fill="none" stroke={active ? "#fff" : "#6b6b73"} strokeWidth={1.5} strokeDasharray="3 3" />
              <text x={x + w / 2} y={y + h / 2 - (w > 140 ? 6 : 2)} textAnchor="middle" className="select-none" style={{ font: `600 ${w < 110 ? 11 : 14}px var(--font-figtree)`, fill: active ? "#fff" : "#0e0e10" }}>
                {r.name}
              </text>
              {w > 100 && (
                <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" style={{ font: "500 11px var(--font-figtree)", fill: active ? "#fff" : "#6b6b73" }}>
                  {r.area_sqft} sq ft{r.scene_id && onRoom ? " · 360°" : ""}
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{hover ? `${hover.name} — ${hover.area_sqft} sq ft (${Math.round((hover.area_sqft / total) * 100)}% of carpet)` : onRoom ? "Tap a room to walk into it in 360°" : "Approximate layout · not to scale"}</span>
        <span className="num">{total.toLocaleString("en-IN")} sq ft total</span>
      </div>
    </div>
  );
}
