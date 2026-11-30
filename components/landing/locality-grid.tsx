"use client";

import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { LineDot, PowerGlyph, WaterGlyph } from "@/components/icons/glyphs";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Chip } from "@/components/ui/primitives";
import type { Locality } from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";

const ZONES = ["All", "Central", "East", "ORR", "South", "West", "North"] as const;
const SORTS = [
  { id: "name", label: "A–Z" },
  { id: "rent_asc", label: "Rent: low to high" },
  { id: "rent_desc", label: "Rent: high to low" },
  { id: "water", label: "Best water" },
  { id: "metro", label: "Closest metro" },
] as const;

export function FloodBadge({ risk }: { risk: Locality["flood_risk"] }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", risk === "low" ? "bg-cubbon-50 text-cubbon" : risk === "medium" ? "bg-marigold-50 text-[#9a6a00]" : "bg-danger-50 text-danger")}>
      {risk} flood risk
    </span>
  );
}

function Score({ glyph, label, value }: { glyph: React.ReactNode; label: string; value: number }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] text-muted">
        {glyph} {label}
      </p>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
          <span className={cn("block h-full rounded-full", value >= 7 ? "bg-cubbon" : value >= 5 ? "bg-marigold" : "bg-danger")} style={{ width: `${value * 10}%` }} />
        </span>
        <span className="text-xs font-semibold num">{value}/10</span>
      </div>
    </div>
  );
}

export function LocalityGrid({ localities }: { localities: Locality[] }) {
  const [zone, setZone] = useState<(typeof ZONES)[number]>("All");
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("name");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    let l = localities.filter((x) => (zone === "All" || x.zone === zone) && x.name.toLowerCase().includes(q.trim().toLowerCase()));
    l = [...l].sort((a, b) =>
      sort === "rent_asc" ? a.avg_rent_2bhk - b.avg_rent_2bhk : sort === "rent_desc" ? b.avg_rent_2bhk - a.avg_rent_2bhk : sort === "water" ? b.water_score - a.water_score : sort === "metro" ? a.metro_km - b.metro_km : a.name.localeCompare(b.name),
    );
    return l;
  }, [localities, zone, sort, q]);

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {ZONES.map((z) => (
            <Chip key={z} active={zone === z} onClick={() => setZone(z)} className="shrink-0">
              {z === "ORR" ? "ORR & South-East" : z}
            </Chip>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-full border border-line px-3.5 lg:w-56 lg:flex-none">
            <Search className="h-4 w-4 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full bg-transparent text-sm outline-none" aria-label="Search localities" />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-10 rounded-full border border-line bg-white px-3.5 text-sm outline-none" aria-label="Sort">
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="mt-6 text-sm text-muted">{list.length} localities</p>
      <motion.div layout className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {list.map((l) => (
            <motion.div key={l.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.25 }}>
              <Link href={`/localities/${l.slug}`} className="glyph-host group block h-full overflow-hidden rounded-[16px] border border-line bg-white transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]">
                <div className="relative aspect-[16/9] overflow-hidden bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.image_url.replace("w=1200", "w=700")} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold">{l.zone === "ORR" ? "ORR & South-East" : `${l.zone} Bangalore`}</span>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-lg font-semibold">{l.name}</p>
                    <FloodBadge risk={l.flood_risk} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{l.blurb}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted">2BHK rent</p>
                      <p className="font-semibold num">{formatINR(l.avg_rent_2bhk)}</p>
                    </div>
                    <div>
                      <p className="text-muted">₹ / sq ft</p>
                      <p className="font-semibold num">{l.avg_price_sqft.toLocaleString("en-IN")}</p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1 text-muted">
                        <LineDot size={12} line={l.metro_line} /> Metro
                      </p>
                      <p className="font-semibold">{l.metro_line ? `${l.metro_line} · ${l.metro_km} km` : `${l.metro_km} km`}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
                    <Score glyph={<WaterGlyph size={18} level={l.water_score / 10} />} label="Water" value={l.water_score} />
                    <Score glyph={<PowerGlyph size={18} cells={Math.round((l.power_score / 10) * 4)} />} label="Power" value={l.power_score} />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
