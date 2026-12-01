import "server-only";
import { db, nowIso, one } from "@/lib/db";
import { LOCALITIES } from "@/data/localities";
import { distanceKm } from "@/lib/utils";
import type { Locality, Property, PropertyMetric } from "@/lib/types";

export type SearchParams = Record<string, string | undefined>;

export interface ListingCard {
  id: string;
  slug: string;
  title: string;
  intent: Property["intent"];
  category: Property["category"];
  price: number;
  deposit_months: number;
  area_sqft: number;
  bhk: number;
  bathrooms: number;
  furnishing: Property["furnishing"];
  seats: number | null;
  lat: number;
  lng: number;
  locality: { slug: string; name: string; zone: string };
  metro_walk_min: number | null;
  photos: string[];
  verified: boolean;
  last_confirmed_at: string | null;
  highlights: string[];
  status: Property["status"];
  scenes: number;
  is_new_project: boolean;
  created_at: string;
  view_count: number;
  match?: number;
}

const locById = new Map(LOCALITIES.map((l) => [l.id, l]));
export const localityById = (id: string) => locById.get(id);
export const localityBySlug = (slug: string) => LOCALITIES.find((l) => l.slug === slug);

export async function getLocalities(): Promise<Locality[]> {
  return LOCALITIES;
}

/** Filters that read per-property metrics. */
const METRIC_FILTERS: Record<string, { key: string; test: (v: PropertyMetric["value"], param: string) => boolean }> = {
  water24: { key: "water_24x7", test: (v) => v === true },
  cauvery: { key: "water_source", test: (v) => String(v).includes("Cauvery") },
  backup: { key: "power_backup", test: (v) => v === "Full DG backup" },
  maxcuts: { key: "power_cuts_month", test: (v, p) => Number(v) <= Number(p) },
  pets: { key: "pets_allowed", test: (v) => v === true },
  bachelors: { key: "bachelors_allowed", test: (v) => v === true },
  nonveg: { key: "nonveg_allowed", test: (v) => v === true },
  visitors: { key: "visitors_allowed", test: (v) => v === "Anytime" },
  nocurfew: { key: "gate_curfew", test: (v) => v === "None" },
  pool: { key: "swimming_pool", test: (v) => v === true },
  gym: { key: "gym", test: (v) => v === true },
  househelp: { key: "house_help", test: (v) => v === true },
  gated: { key: "gated", test: (v) => v === true },
  fiber: { key: "max_broadband_mbps", test: (v, p) => Number(v) >= Number(p) },
  access247: { key: "access_24x7", test: (v) => v === true },
  noflood: { key: "waterlogging_history", test: (v) => v === false },
  ev: { key: "ev_charging", test: (v) => v === true },
  pgas: { key: "piped_gas", test: (v) => v === true },
};
export const METRIC_FILTER_KEYS = Object.keys(METRIC_FILTERS);

export async function searchProperties(sp: SearchParams) {
  let props = await db.select("properties", { eq: { status: "live" } });

  // ── basics ──
  const mode = sp.mode; // rent | buy | workspace | coliving
  if (mode === "rent") props = props.filter((p) => p.intent === "rent" && !["office", "coworking", "retail"].includes(p.category));
  if (mode === "buy") props = props.filter((p) => p.intent === "sale");
  if (mode === "workspace") props = props.filter((p) => ["office", "coworking", "retail"].includes(p.category));
  if (mode === "coliving") props = props.filter((p) => ["pg", "coliving"].includes(p.category));
  if (sp.intent) props = props.filter((p) => sp.intent!.split(",").includes(p.intent));
  if (sp.category) props = props.filter((p) => sp.category!.split(",").includes(p.category));
  if (sp.loc) {
    const ids = sp.loc.split(",").map((s) => localityBySlug(s)?.id).filter(Boolean);
    props = props.filter((p) => ids.includes(p.locality_id));
  }
  if (sp.zone) props = props.filter((p) => sp.zone!.split(",").includes(localityById(p.locality_id)?.zone ?? ""));
  if (sp.min) props = props.filter((p) => p.price >= Number(sp.min));
  if (sp.max) props = props.filter((p) => p.price <= Number(sp.max));
  if (sp.bhk) {
    const b = sp.bhk.split(",").map(Number);
    props = props.filter((p) => b.some((x) => (x >= 4 ? p.bhk >= 4 : p.bhk === x)));
  }
  if (sp.furnishing) props = props.filter((p) => sp.furnishing!.split(",").includes(p.furnishing));
  if (sp.tenant) props = props.filter((p) => p.tenant_pref === "any" || p.tenant_pref === sp.tenant);
  if (sp.deposit) props = props.filter((p) => p.deposit_months <= Number(sp.deposit));
  if (sp.minarea) props = props.filter((p) => p.area_sqft >= Number(sp.minarea));
  if (sp.seats) props = props.filter((p) => (p.seats ?? 0) >= Number(sp.seats));
  if (sp.metro) props = props.filter((p) => (localityById(p.locality_id)?.metro_km ?? 99) <= Number(sp.metro));
  if (sp.flood === "low") props = props.filter((p) => localityById(p.locality_id)?.flood_risk === "low");
  if (sp.newproject) props = props.filter((p) => p.is_new_project);
  if (sp.available) props = props.filter((p) => p.available_from <= sp.available!);
  if (sp.fresh) props = props.filter((p) => p.last_confirmed_at && Date.now() - new Date(p.last_confirmed_at).getTime() < 7 * 86400000);
  if (sp.q) {
    const q = sp.q.toLowerCase();
    props = props.filter((p) => `${p.title} ${p.address} ${localityById(p.locality_id)?.name}`.toLowerCase().includes(q));
  }
  if (sp.bbox) {
    const [s, w, n, e] = sp.bbox.split(",").map(Number);
    props = props.filter((p) => p.lat >= s! && p.lat <= n! && p.lng >= w! && p.lng <= e!);
  }
  // Hide stale listings (not re-confirmed in 14 days)
  props = props.filter((p) => !p.last_confirmed_at || Date.now() - new Date(p.last_confirmed_at).getTime() < 14 * 86400000);

  // ── metric filters ──
  const active = METRIC_FILTER_KEYS.filter((k) => sp[k]);
  const metricKeys = [...new Set([...active.map((k) => METRIC_FILTERS[k]!.key), "metro_walk_min"])];
  const ids = props.map((p) => p.id);
  const metrics = ids.length ? await db.select("property_metrics", { in: { key: metricKeys, property_id: ids } }) : [];
  const mByProp = new Map<string, Record<string, PropertyMetric>>();
  for (const m of metrics) {
    const rec = mByProp.get(m.property_id) ?? {};
    rec[m.key] = m;
    mByProp.set(m.property_id, rec);
  }
  if (active.length)
    props = props.filter((p) =>
      active.every((k) => {
        const f = METRIC_FILTERS[k]!;
        const m = mByProp.get(p.id)?.[f.key];
        return m ? f.test(m.value, sp[k]!) : false;
      }),
    );
  if (sp.verified) props = props.filter((p) => !!p.verified_at);

  // ── sort ──
  const sort = sp.sort ?? "recommended";
  if (sort === "price_asc") props.sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") props.sort((a, b) => b.price - a.price);
  else if (sort === "newest") props.sort((a, b) => b.created_at.localeCompare(a.created_at));
  else if (sort === "popular") props.sort((a, b) => b.view_count - a.view_count);
  else props.sort((a, b) => score(b) - score(a));

  const cards = await toCards(props, mByProp);
  return { items: cards, total: cards.length };
}

function score(p: Property) {
  const fresh = p.last_confirmed_at ? Math.max(0, 14 - (Date.now() - new Date(p.last_confirmed_at).getTime()) / 86400000) : 0;
  return fresh * 3 + Math.log10(p.view_count + 1) * 4 + (p.verified_at ? 6 : 0);
}

export async function toCards(props: Property[], mByProp?: Map<string, Record<string, PropertyMetric>>): Promise<ListingCard[]> {
  if (!props.length) return [];
  const ids = props.map((p) => p.id);
  const [media, scenes, metroMetrics] = await Promise.all([
    db.select("property_media", { in: { property_id: ids }, eq: { kind: "photo" }, order: { col: "sort" } }),
    db.select("tour_scenes", { in: { property_id: ids } }),
    mByProp ? Promise.resolve([]) : db.select("property_metrics", { in: { property_id: ids }, eq: { key: "metro_walk_min" } }),
  ]);
  const photos = new Map<string, string[]>();
  for (const m of media) photos.set(m.property_id, [...(photos.get(m.property_id) ?? []), m.url]);
  const sceneCount = new Map<string, number>();
  for (const s of scenes) sceneCount.set(s.property_id, (sceneCount.get(s.property_id) ?? 0) + 1);
  const metro = new Map<string, number>();
  if (mByProp) for (const [pid, rec] of mByProp) if (rec.metro_walk_min) metro.set(pid, Number(rec.metro_walk_min.value));
  for (const m of metroMetrics) metro.set(m.property_id, Number(m.value));

  return props.map((p) => {
    const loc = localityById(p.locality_id);
    return {
      id: p.id, slug: p.slug, title: p.title, intent: p.intent, category: p.category, price: p.price, deposit_months: p.deposit_months,
      area_sqft: p.area_sqft, bhk: p.bhk, bathrooms: p.bathrooms, furnishing: p.furnishing, seats: p.seats, lat: p.lat, lng: p.lng,
      locality: { slug: loc?.slug ?? "", name: loc?.name ?? "Bengaluru", zone: loc?.zone ?? "" },
      metro_walk_min: loc?.metro_station ? metro.get(p.id) ?? null : null,
      photos: (photos.get(p.id) ?? [p.cover_url]).slice(0, 5).filter(Boolean),
      verified: !!p.verified_at, last_confirmed_at: p.last_confirmed_at, highlights: p.highlights, status: p.status,
      scenes: sceneCount.get(p.id) ?? 0, is_new_project: p.is_new_project, created_at: p.created_at, view_count: p.view_count,
    };
  });
}

export async function getFeatured(mode: "rent" | "buy" | "workspace" | "coliving", n = 8) {
  const { items } = await searchProperties({ mode, sort: "popular" });
  return items.slice(0, n);
}

export async function getPropertyDetail(slug: string) {
  const property = await one("properties", { slug });
  if (!property) return null;
  const pid = property.id;
  const [metrics, media, scenes, plan, slots, reviews, updates, owner] = await Promise.all([
    db.select("property_metrics", { eq: { property_id: pid } }),
    db.select("property_media", { eq: { property_id: pid }, order: { col: "sort" } }),
    db.select("tour_scenes", { eq: { property_id: pid }, order: { col: "sort" } }),
    one("floor_plans", { property_id: pid }),
    db.select("visit_slots", { eq: { property_id: pid } }),
    db.select("reviews", { eq: { property_id: pid }, order: { col: "created_at", asc: false } }),
    db.select("project_updates", { eq: { property_id: pid }, order: { col: "date" } }),
    one("profiles", { id: property.owner_id }),
  ]);
  const locality = localityById(property.locality_id)!;
  const pois = await db.select("pois", { eq: { locality_id: property.locality_id } });
  const nearbyRaw = (await db.select("properties", { eq: { status: "live", category: property.category } }))
    .filter((p) => p.id !== pid)
    .map((p) => ({ p, d: distanceKm(p, property) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
    .map((x) => x.p);
  const nearby = await toCards(nearbyRaw);
  return {
    property,
    locality,
    metrics: Object.fromEntries(metrics.map((m) => [m.key, m])) as Record<string, PropertyMetric>,
    media,
    scenes,
    plan,
    slots,
    reviews,
    updates,
    pois,
    nearby,
    owner: owner
      ? { id: owner.id, full_name: owner.full_name, avatar_url: owner.avatar_url, kyc_status: owner.kyc_status, response_rate: owner.response_rate, created_at: owner.created_at, company: owner.company ?? null, website: owner.website ?? null }
      : null,
  };
}
export type PropertyDetail = NonNullable<Awaited<ReturnType<typeof getPropertyDetail>>>;

export async function recordView(id: string) {
  const p = await one("properties", { id });
  if (p) await db.update("properties", { id }, { view_count: p.view_count + 1 });
}

export async function getCompareData(ids: string[]) {
  if (!ids.length) return [];
  const props = await db.select("properties", { in: { id: ids } });
  const metrics = await db.select("property_metrics", { in: { property_id: ids } });
  const cards = await toCards(props);
  return cards.map((c) => ({
    card: c,
    property: props.find((p) => p.id === c.id)!,
    metrics: Object.fromEntries(metrics.filter((m) => m.property_id === c.id).map((m) => [m.key, m])) as Record<string, PropertyMetric>,
  }));
}

/* ── favorites ── */
export async function getFavoriteIds(userId: string) {
  return (await db.select("favorites", { eq: { user_id: userId } })).map((f) => f.property_id);
}
export async function toggleFavorite(userId: string, propertyId: string) {
  const existing = await one("favorites", { user_id: userId, property_id: propertyId });
  if (existing) {
    await db.remove("favorites", { user_id: userId, property_id: propertyId });
    return false;
  }
  await db.insert("favorites", { user_id: userId, property_id: propertyId, created_at: nowIso() });
  return true;
}
export async function getFavoriteCards(userId: string) {
  const ids = await getFavoriteIds(userId);
  if (!ids.length) return [];
  return toCards(await db.select("properties", { in: { id: ids } }));
}

export async function localityStats(localityId: string) {
  const props = await db.select("properties", { eq: { locality_id: localityId, status: "live" } });
  return { count: props.length, rent: props.filter((p) => p.intent === "rent").length, sale: props.filter((p) => p.intent === "sale").length };
}

/* ── demand signals (real counts only — shown as honest social proof) ── */
export async function getDemandSignals(propertyId: string) {
  const [favs, visits] = await Promise.all([db.select("favorites", { eq: { property_id: propertyId } }), db.select("visits", { eq: { property_id: propertyId } })]);
  const now = Date.now();
  const week = 7 * 86400000;
  const active = visits.filter((v) => v.status !== "cancelled");
  return {
    saves: favs.length,
    upcomingVisits: active.filter((v) => {
      const t = new Date(v.starts_at).getTime();
      return t > now && t - now < week;
    }).length,
    requestsThisWeek: active.filter((v) => now - new Date(v.created_at).getTime() < week).length,
  };
}
