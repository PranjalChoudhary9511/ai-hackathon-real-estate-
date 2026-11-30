"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, List, Map as MapIcon, MapPin, SlidersHorizontal, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ListingCard } from "@/components/property/listing-card";
import { Button } from "@/components/ui/button";
import { Chip, Empty, Input, Select, Switch } from "@/components/ui/primitives";
import { LOCALITIES, ZONES } from "@/data/localities";
import type { ListingCard as Card, SearchParams } from "@/lib/data/properties";
import { cn } from "@/lib/utils";
import { BUDGETS, DRAWER_KEYS, FILTER_GROUPS, MODES, type FilterDef } from "./filters";

const MapView = dynamic(() => import("./map-view"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse rounded-[16px] bg-sand" /> });

const SORTS = [
  { value: "recommended", label: "Recommended" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest" },
  { value: "popular", label: "Most viewed" },
];

export function SearchView({ items, total, params, savedIds, heading }: { items: Card[]; total: number; params: SearchParams; savedIds: string[]; heading: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [hovered, setHovered] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [mobileMap, setMobileMap] = useState(false);
  const [showMap, setShowMap] = useState(true);
  const mode = params.mode ?? "";

  const push = (patch: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...patch })) if (v !== undefined && v !== null && v !== "") next.set(k, String(v));
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const activeDrawer = DRAWER_KEYS.filter((k) => params[k]).length;
  const locs = (params.loc ?? "").split(",").filter(Boolean);
  const bhk = (params.bhk ?? "").split(",").filter(Boolean);
  const budgets = BUDGETS[mode] ?? BUDGETS.rent!;
  const showBhk = mode === "" || mode === "rent" || mode === "buy";

  return (
    <div>
      {/* ── filter bar ── */}
      <div className="sticky top-16 z-30 border-b border-line bg-white/95 backdrop-blur md:top-[72px]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-4 py-3 md:px-6">
          <div className="flex rounded-full bg-sand p-1">
            {MODES.map((m) => (
              <button key={m.id} onClick={() => push({ mode: mode === m.id ? null : m.id, min: null, max: null, category: null })} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium transition", mode === m.id ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}>
                {m.label}
              </button>
            ))}
          </div>
          <LocalityPicker value={locs} onChange={(v) => push({ loc: v.join(",") || null, bbox: null })} />
          <Popover label={params.max || params.min ? `${budgetLabel(budgets, params.min)} – ${budgetLabel(budgets, params.max)}` : "Budget"} active={!!(params.max || params.min)}>
            <div className="grid w-64 grid-cols-2 gap-2 p-4">
              <label className="text-xs font-semibold text-muted">
                Min
                <Select className="mt-1 h-10" value={params.min ?? ""} onChange={(e) => push({ min: e.target.value || null })}>
                  <option value="">Any</option>
                  {budgets.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                  {params.min && !budgets.some((b) => b.value === params.min) && <option value={params.min}>{budgetLabel(budgets, params.min)}</option>}
                </Select>
              </label>
              <label className="text-xs font-semibold text-muted">
                Max
                <Select className="mt-1 h-10" value={params.max ?? ""} onChange={(e) => push({ max: e.target.value || null })}>
                  <option value="">Any</option>
                  {budgets.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                  {params.max && !budgets.some((b) => b.value === params.max) && <option value={params.max}>{budgetLabel(budgets, params.max)}</option>}
                </Select>
              </label>
            </div>
          </Popover>
          {showBhk && (
            <div className="hidden items-center gap-1 lg:flex">
              {["1", "2", "3", "4"].map((b) => (
                <Chip key={b} active={bhk.includes(b)} onClick={() => push({ bhk: (bhk.includes(b) ? bhk.filter((x) => x !== b) : [...bhk, b]).join(",") || null })}>
                  {b === "4" ? "4+" : b} BHK
                </Chip>
              ))}
            </div>
          )}
          <Chip active={!!params.verified} onClick={() => push({ verified: params.verified ? null : "1" })} className="hidden md:inline-flex">
            <Check className="h-3.5 w-3.5" /> Verified
          </Chip>
          <Chip active={!!params.water24} onClick={() => push({ water24: params.water24 ? null : "1" })} className="hidden xl:inline-flex">
            24×7 water
          </Chip>
          <Chip active={!!params.backup} onClick={() => push({ backup: params.backup ? null : "1" })} className="hidden xl:inline-flex">
            Power backup
          </Chip>
          <button onClick={() => setDrawer(true)} className={cn("inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium", activeDrawer ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40")}>
            <SlidersHorizontal className="h-4 w-4" /> Filters {activeDrawer > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] text-ink">{activeDrawer}</span>}
          </button>
          <div className="ml-auto flex items-center gap-2">
            <Select className="h-9 w-auto rounded-full text-[13px]" value={params.sort ?? "recommended"} onChange={(e) => push({ sort: e.target.value })} aria-label="Sort">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
            <button onClick={() => setShowMap((v) => !v)} className="hidden h-9 items-center gap-2 rounded-full border border-line px-3.5 text-[13px] font-medium hover:border-ink/40 lg:inline-flex">
              {showMap ? <List className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />} {showMap ? "Hide map" : "Show map"}
            </button>
          </div>
        </div>
      </div>

      <div className={cn("mx-auto grid max-w-[1600px] gap-6 px-4 md:px-6", showMap ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,42%)]" : "")}>
        {/* ── results ── */}
        <section className={cn("py-6 transition-opacity", pending && "opacity-60")}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="display text-4xl md:text-5xl">{heading}</h1>
              <p className="mt-1 text-sm text-muted">
                <span className="font-semibold text-ink num">{total}</span> {total === 1 ? "place" : "places"} in {locs.length ? locs.map((s) => LOCALITIES.find((l) => l.slug === s)?.name).join(", ") : "Bangalore"} · every one checked by our field team
              </p>
            </div>
            {!!(activeDrawer > 0 || locs.length || params.max || params.min || params.bbox || bhk.length) && (
              <button onClick={() => push(Object.fromEntries([...DRAWER_KEYS, "loc", "min", "max", "bhk", "bbox", "q"].map((k) => [k, null])))} className="text-sm font-medium text-terra hover:underline">
                Clear all filters
              </button>
            )}
          </div>
          {params.bbox && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-sm text-sky">
              <MapPin className="h-4 w-4" /> Showing the map area
              <button onClick={() => push({ bbox: null })} aria-label="Clear map area"><X className="h-4 w-4" /></button>
            </div>
          )}
          {items.length ? (
            <div className={cn("grid gap-x-6 gap-y-10 sm:grid-cols-2", showMap ? "xl:grid-cols-2 2xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4")}>
              {items.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.04, ease: [0.2, 0, 0, 1] }}>
                  <ListingCard card={c} saved={savedIds.includes(c.id)} onHover={setHovered} highlighted={hovered === c.id} />
                </motion.div>
              ))}
            </div>
          ) : (
            <Empty title="Nothing matches all of that — yet" body="Try relaxing a filter or two. Listings that haven't been re-confirmed in 14 days are hidden so you never chase a rented flat." action={<Button variant="outline" onClick={() => push(Object.fromEntries(DRAWER_KEYS.map((k) => [k, null])))}>Reset filters</Button>} />
          )}
        </section>

        {/* ── map ── */}
        {showMap && (
          <aside className="hidden py-6 lg:block">
            <div className="sticky top-[150px] h-[calc(100vh-170px)]">
              <MapView items={items} hovered={hovered} onHover={setHovered} onSearchArea={(bbox) => push({ bbox, loc: null })} />
            </div>
          </aside>
        )}
      </div>

      {/* mobile map toggle */}
      <button onClick={() => setMobileMap((v) => !v)} className="fixed bottom-20 left-1/2 z-40 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-[var(--shadow-pop)] lg:hidden">
        {mobileMap ? <><List className="h-4 w-4" /> List</> : <><MapIcon className="h-4 w-4" /> Map</>}
      </button>
      <AnimatePresence>
        {mobileMap && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-x-0 bottom-0 top-[124px] z-30 bg-white p-2 lg:hidden">
            <MapView items={items} hovered={hovered} onHover={setHovered} onSearchArea={(bbox) => { push({ bbox, loc: null }); setMobileMap(false); }} />
          </motion.div>
        )}
      </AnimatePresence>

      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} params={params} mode={mode} total={total} onApply={(patch) => push(patch)} pending={pending} />
    </div>
  );
}

/** Preset label, or a formatted amount for budgets set elsewhere (e.g. the landing page's "Under ₹35k"). */
function budgetLabel(options: { value: string; label: string }[], v?: string) {
  if (!v) return "Any";
  const preset = options.find((b) => b.value === v)?.label;
  if (preset) return preset;
  const n = Number(v);
  if (!n) return "Any";
  return n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)} L` : `₹${+(n / 1000).toFixed(1)}k`;
}

function Popover({ label, active, children }: { label: string; active?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", on);
    return () => document.removeEventListener("mousedown", on);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((v) => !v)} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium", active ? "border-ink bg-ink text-white" : "border-line hover:border-ink/40")}>
        {label} <ChevronDown className="h-3.5 w-3.5" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="absolute left-0 z-40 mt-2 rounded-[14px] border border-line bg-white shadow-[var(--shadow-pop)]">
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LocalityPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.toLowerCase();
    return LOCALITIES.filter((l) => !s || l.name.toLowerCase().includes(s));
  }, [q]);
  const label = value.length ? (value.length === 1 ? LOCALITIES.find((l) => l.slug === value[0])?.name ?? "1 locality" : `${value.length} localities`) : "Locality";
  return (
    <Popover label={label} active={value.length > 0}>
      <div className="w-80 p-3">
        <Input autoFocus placeholder="Search localities…" value={q} onChange={(e) => setQ(e.target.value)} className="h-10" />
        <div className="mt-2 max-h-80 overflow-auto">
          {ZONES.map((z) => {
            const zl = list.filter((l) => l.zone === z);
            if (!zl.length) return null;
            return (
              <div key={z} className="py-1">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{z === "ORR" ? "ORR & South-East" : z}</p>
                {zl.map((l) => {
                  const on = value.includes(l.slug);
                  return (
                    <button key={l.id} onClick={() => onChange(on ? value.filter((x) => x !== l.slug) : [...value, l.slug])} className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-sm hover:bg-sand">
                      {l.name}
                      {on && <Check className="h-4 w-4 text-terra" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </Popover>
  );
}

function FilterDrawer({ open, onClose, params, mode, total, onApply, pending }: { open: boolean; onClose: () => void; params: SearchParams; mode: string; total: number; onApply: (p: Record<string, string | null>) => void; pending: boolean }) {
  const set = (k: string, v: string | null) => onApply({ [k]: v });
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }} className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-[var(--shadow-pop)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold">All filters</h2>
                <p className="text-xs text-muted">Filters on real, verified data — not seller claims.</p>
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-sand"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 space-y-8 overflow-auto px-5 py-6">
              {FILTER_GROUPS.filter((g) => !g.modes || g.modes.includes(mode)).map((g) => (
                <section key={g.title}>
                  <h3 className="eyebrow mb-3">{g.title}</h3>
                  <div className="space-y-4">
                    {g.filters.map((f) => <FilterControl key={f.key} def={f} value={params[f.key]} onChange={(v) => set(f.key, v)} />)}
                  </div>
                </section>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-4">
              <button className="text-sm font-medium underline" onClick={() => onApply(Object.fromEntries(DRAWER_KEYS.map((k) => [k, null])))}>Clear</button>
              <Button onClick={onClose} disabled={pending}>{pending ? "Updating…" : `Show ${total} places`}</Button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function FilterControl({ def, value, onChange }: { def: FilterDef; value?: string; onChange: (v: string | null) => void }) {
  if (def.type === "toggle")
    return (
      <div className="flex items-center justify-between gap-4">
        <span className="text-[15px]">{def.label}</span>
        <Switch checked={!!value} onChange={(v) => onChange(v ? "1" : null)} />
      </div>
    );
  if (def.type === "chips") {
    const vals = (value ?? "").split(",").filter(Boolean);
    return (
      <div>
        <p className="mb-2 text-[15px]">{def.label}</p>
        <div className="flex flex-wrap gap-2">
          {def.options.map((o) => {
            const on = vals.includes(o.value);
            return (
              <Chip key={o.value} active={on} onClick={() => {
                if (def.multi) onChange((on ? vals.filter((x) => x !== o.value) : [...vals, o.value]).join(",") || null);
                else onChange(on ? null : o.value);
              }}>
                {o.label}
              </Chip>
            );
          })}
        </div>
      </div>
    );
  }
  if (def.type === "date")
    return (
      <label className="block text-[15px]">
        {def.label}
        <Input type="date" className="mt-2" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} />
      </label>
    );
  if (def.type === "number")
    return (
      <label className="block text-[15px]">
        {def.label}
        <Input type="number" inputMode="numeric" className="mt-2" placeholder={def.placeholder} defaultValue={value ?? ""} onBlur={(e) => onChange(e.target.value || null)} />
      </label>
    );
  return null;
}
