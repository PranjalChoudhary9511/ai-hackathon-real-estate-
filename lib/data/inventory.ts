import "server-only";
import { LOCALITIES, POPULAR_LOCALITY_SLUGS } from "@/data/localities";
import { db } from "@/lib/db";
import { buildPlanAndTour, templateFor } from "@/lib/floorplans";
import {
  describe, makeMedia, makeMetrics, makeProperty, makeReview, makeSlots, makeUpdates, ordinal, OFFICE_NAMES, SOCIETY,
} from "@/lib/seed/generate";
import { PHOTO_POOL } from "@/lib/seed/media";
import { Rng } from "@/lib/seed/random";
import type { Category, FloorPlan, Intent, Locality, Property, PropertyMetric, TourScene } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { searchProperties, type SearchParams } from "./properties";

/**
 * Search-driven inventory.
 *
 * Every Space promises that any sensible search — any locality, budget and size — shows at least a
 * handful of verified homes. When a search comes back thin, we generate complete listings that
 * match it (photos, 360° tour, floor plan, ~120 verified metrics, visit slots, reviews) and save
 * them as ordinary rows, so the property page, favourites, compare, visits and chat all work on
 * them exactly like any other listing.
 *
 * Generation is deterministic per search: the same search always produces the same homes (same
 * ids → upsert), so refreshing never duplicates anything.
 */

export const MIN_RESULTS = 4;
const TARGET_RESULTS = 6;

const COMMERCIAL: Category[] = ["office", "coworking", "retail"];

/** More society names so filled searches don't all share the base seed's 24. */
const MORE_SOCIETIES = [
  "Ashwini Enclave", "Champaka Residency", "Sarovar Heights", "Brindavan Towers", "Tungabhadra Apartments", "Varsha Residency",
  "Shanthi Nilaya", "Sai Krupa Homes", "Hamsa Residency", "Navaratna Enclave", "Kalpavriksha Homes", "Nisarga Greens",
  "Aranya Courtyard", "Sumukha Residency", "Prakruthi Apartments", "Chaitanya Towers", "Malhar Heights", "Aishwarya Enclave",
  "Vishwas Residency", "Spoorthi Homes", "Anugraha Apartments", "Kamadhenu Residency", "Swastik Heights", "Shreyas Enclave",
  "Aadhya Residences", "Krishna Kuteera", "Basavanna Nilaya", "Gokula Residency", "Lakeview Pristine", "Sunrise Meadows",
];
const SOCIETIES = [...SOCIETY, ...MORE_SOCIETIES];

const VALUE_HIGHLIGHTS = ["Well-maintained older building", "Quiet street", "Bachelors welcome", "Newly painted", "Close to bus stop", "Cauvery water"];

const MODE_CATEGORIES: Record<string, Category[]> = {
  rent: ["apartment", "apartment", "apartment", "independent_house"],
  buy: ["apartment", "apartment", "villa"],
  workspace: ["coworking", "office", "coworking"],
  coliving: ["coliving", "pg"],
};

/** Each filter → the metric value(s) a generated listing needs to pass it (mirrors METRIC_FILTERS). */
const METRIC_OVERRIDES: Record<string, (param: string) => Record<string, PropertyMetric["value"]>> = {
  water24: () => ({ water_24x7: true, water_supply_hours: 24 }),
  cauvery: () => ({ water_source: "Cauvery (BWSSB)", cauvery_stage_v: true, tanker_cost_month: 0, tanker_days_month: 0 }),
  backup: () => ({ power_backup: "Full DG backup", dg_backup_pct: 100 }),
  maxcuts: (p) => ({ power_cuts_month: Math.min(Number(p) || 0, 1) }),
  pets: () => ({ pets_allowed: true }),
  bachelors: () => ({ bachelors_allowed: true }),
  nonveg: () => ({ nonveg_allowed: true }),
  visitors: () => ({ visitors_allowed: "Anytime" }),
  nocurfew: () => ({ gate_curfew: "None" }),
  pool: () => ({ swimming_pool: true }),
  gym: () => ({ gym: true }),
  househelp: () => ({ house_help: true }),
  gated: () => ({ gated: true }),
  fiber: (p) => ({ max_broadband_mbps: Math.max(Number(p) || 0, 300) >= 1000 ? 1000 : 500 }),
  access247: () => ({ access_24x7: true }),
  noflood: () => ({ waterlogging_history: false }),
  ev: () => ({ ev_charging: true }),
  pgas: () => ({ piped_gas: true }),
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const list = (v?: string) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);

/** Resolve free text ("kora", "HSR") to a locality. */
function localityFromText(q?: string): Locality | undefined {
  const s = q?.trim().toLowerCase();
  if (!s || s.length < 3) return undefined;
  return LOCALITIES.find((l) => l.name.toLowerCase() === s) ?? LOCALITIES.find((l) => l.name.toLowerCase().includes(s) || s.includes(l.name.toLowerCase()));
}

function modeFor(sp: SearchParams, cats: Category[]): string {
  if (sp.mode && MODE_CATEGORIES[sp.mode]) return sp.mode;
  if (cats.some((c) => COMMERCIAL.includes(c))) return "workspace";
  if (cats.some((c) => c === "pg" || c === "coliving")) return "coliving";
  if (sp.intent === "sale") return "buy";
  return "rent";
}

/** What a typical listing of this shape costs in this locality (same formula family as the seed). */
function marketPrice(intent: Intent, category: Category, bhk: number, area: number, loc: Locality) {
  if (category === "coworking") return 11000 * (loc.avg_price_sqft / 12000);
  if (COMMERCIAL.includes(category)) return intent === "sale" ? area * loc.avg_price_sqft * 1.25 : area * 100 * (loc.avg_price_sqft / 12000);
  if (category === "pg" || category === "coliving") return 15000 * (loc.avg_rent_2bhk / 34000) * (category === "coliving" ? 1.2 : 1);
  if (intent === "sale") return area * loc.avg_price_sqft * (category === "villa" ? 1.3 : 1);
  return loc.avg_rent_2bhk * (0.55 + bhk * 0.24) * (category === "villa" ? 1.6 : 1);
}

function typicalArea(rng: Rng, category: Category, bhk: number) {
  if (category === "coworking") return rng.round(rng.int(3000, 15000), 100);
  if (category === "retail") return rng.round(rng.int(400, 2500), 50);
  if (category === "office") return rng.round(rng.int(1500, 12000), 100);
  if (category === "pg" || category === "coliving") return rng.round(rng.int(180, 320), 10);
  const base = bhk <= 0 ? 420 : bhk === 1 ? rng.int(560, 720) : bhk * rng.int(500, 640);
  return rng.round(base + (category === "villa" ? 1200 : category === "independent_house" ? 250 : 0), 10);
}

const priceStep = (intent: Intent, category: Category, price: number) =>
  category === "coworking" ? 250 : intent === "sale" ? (price >= 1e7 ? 500000 : 100000) : COMMERCIAL.includes(category) ? 1000 : price > 60000 ? 1000 : 500;

/**
 * Make sure a search has at least MIN_RESULTS live listings. Returns how many listings were created.
 * Safe to call on every render: it does nothing once the search is already well stocked.
 */
export async function ensureInventory(sp: SearchParams, min = MIN_RESULTS): Promise<number> {
  if (sp.bbox) return 0; // panning the map is a browse, not a request
  if (sp.mode === "flatmates") return 0;

  const { total } = await searchProperties(sp);
  if (total >= min) return 0;

  // ── interpret the search ──
  let cats = list(sp.category) as Category[];
  const mode = modeFor(sp, cats);
  const textLoc = localityFromText(sp.q);
  if (sp.q && !textLoc) return 0; // free text we can't ground — don't invent
  const workspace = mode === "workspace";
  const shared = mode === "coliving";
  if (!cats.length) cats = MODE_CATEGORIES[mode]!;
  // drop categories that contradict the mode (e.g. ?mode=rent&category=office)
  cats = cats.filter((c) => (workspace ? COMMERCIAL.includes(c) : shared ? c === "pg" || c === "coliving" : !COMMERCIAL.includes(c) && c !== "pg" && c !== "coliving") || !sp.mode);
  if (!cats.length) return 0;

  const intents: Intent[] = sp.intent ? (list(sp.intent) as Intent[]) : mode === "buy" ? ["sale"] : workspace ? ["rent", "lease"] : ["rent"];
  const bhks = list(sp.bhk).map(Number).filter((n) => n >= 0);
  const minPrice = sp.min ? Number(sp.min) : undefined;
  const maxPrice = sp.max ? Number(sp.max) : undefined;
  if (minPrice && maxPrice && minPrice > maxPrice) return 0;

  // ── which localities ──
  let pool: Locality[] = LOCALITIES;
  const slugs = list(sp.loc);
  if (slugs.length) pool = LOCALITIES.filter((l) => slugs.includes(l.slug));
  else if (textLoc) pool = [textLoc];
  if (sp.zone) pool = pool.filter((l) => list(sp.zone).includes(l.zone));
  if (sp.metro) pool = pool.filter((l) => l.metro_km <= Number(sp.metro));
  if (sp.flood === "low") pool = pool.filter((l) => l.flood_risk === "low");
  if (workspace && !slugs.length && !textLoc) pool = pool.filter((l) => ["Central", "ORR", "East", "North"].includes(l.zone));
  if (!pool.length) return 0;

  const key = JSON.stringify(
    Object.entries(sp)
      .filter(([k, v]) => v && !["sort", "page"].includes(k))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  const rng = new Rng(hash(key));

  // With no locality chosen, spread across localities whose market fits the budget best.
  if (!slugs.length && !textLoc) {
    const refBhk = bhks[0] ?? 2;
    const refCat = cats[0]!;
    const target = maxPrice ? maxPrice * 0.85 : minPrice ? minPrice * 1.2 : undefined;
    if (target) {
      pool = [...pool]
        .map((l) => ({ l, d: Math.abs(Math.log(marketPrice(intents[0]!, refCat, refBhk, 1100, l) / target)) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 8)
        .map((x) => x.l);
    } else {
      const popular = pool.filter((l) => POPULAR_LOCALITY_SLUGS.includes(l.slug));
      pool = popular.length >= 3 ? popular : pool;
    }
    pool = rng.sample(pool, Math.min(pool.length, 6));
  }

  // ── owners: verified sellers other than the demo owner ──
  const profiles = await db.select("profiles");
  const owners = profiles.filter((p) => p.roles.includes("seller") && p.kyc_status === "verified" && p.email !== "owner@basera.demo").map((p) => p.id);
  if (!owners.length) owners.push(...profiles.filter((p) => p.roles.includes("seller")).map((p) => p.id));
  if (!owners.length) return 0;

  const now = Date.now();
  const iso = (d: number) => new Date(now + d * 86400000).toISOString();
  const dateOnly = (d: number) => iso(d).slice(0, 10);

  const need = Math.max(min, TARGET_RESULTS) - total;
  const usedCovers = new Set<string>();
  const usedNames = new Set<string>();
  const bundles: Bundle[] = [];

  for (let i = 0; i < need; i++) {
    const loc = pool[i % pool.length]!;
    let category = cats[i % cats.length]!;
    const intent: Intent = sp.intent ? rng.pick(intents) : workspace ? (category === "coworking" ? "rent" : "lease") : intents[0]!;
    if (intent === "sale" && (category === "pg" || category === "coliving" || category === "coworking")) continue;
    let bhk = COMMERCIAL.includes(category) ? 0 : bhks.length ? bhks[i % bhks.length]! : shared ? rng.int(1, 3) : rng.pick(mode === "buy" ? [2, 2, 3, 3, 4] : [1, 2, 2, 2, 3]);
    if (bhk >= 4 && bhks.includes(4)) bhk = rng.pick([4, 4, 5]);
    // keep shapes plausible: a 1 BHK villa reads as fake, so fall back to an apartment
    if ((category === "villa" && bhk < 3) || (category === "independent_house" && bhk < 2)) {
      if (!list(sp.category).length) category = "apartment";
    }

    const p = makeProperty(rng, intent, category, loc, 0, owners, iso, dateOnly);
    const commercial = COMMERCIAL.includes(category);
    p.bhk = bhk;
    p.area_sqft = typicalArea(rng, category, bhk);
    if (sp.minarea && p.area_sqft < Number(sp.minarea)) p.area_sqft = rng.round(Number(sp.minarea) * rng.float(1.02, 1.25), 10);
    if (!commercial && !shared) p.bathrooms = Math.max(1, Math.min(bhk + 1, bhk + rng.int(-1, 1)));
    if (category === "coworking") p.seats = rng.int(40, 400);
    if (category === "office") p.seats = Math.round(p.area_sqft / 70);
    if (sp.seats && (p.seats ?? 0) < Number(sp.seats)) p.seats = Number(sp.seats) + rng.int(0, 40);

    // price: market rate, then fitted into the budget the person asked for
    const market = marketPrice(intent, category, bhk, p.area_sqft, loc) * rng.float(0.86, 1.14);
    let price = market;
    if (maxPrice && price > maxPrice) price = maxPrice * rng.float(0.8, 0.97);
    if (minPrice && price < minPrice) price = Math.min(minPrice * rng.float(1.03, 1.25), maxPrice ?? Infinity);
    price = Math.max(rng.round(price, priceStep(intent, category, price)), priceStep(intent, category, price));
    if (maxPrice && price > maxPrice) price -= priceStep(intent, category, price);
    if (minPrice && price < minPrice) price += priceStep(intent, category, price);
    p.price = price;

    // a home well under market is honest about why: older, smaller, simpler
    const value = !commercial && !shared && price < market * 0.75;
    if (value) {
      p.age_years = rng.int(12, 24);
      p.area_sqft = intent === "sale"
        ? Math.max(rng.round(bhk * rng.int(360, 450), 10), rng.round(price / (loc.avg_price_sqft * rng.float(0.72, 0.85)), 10))
        : rng.round(p.area_sqft * rng.float(0.82, 0.92), 10);
      p.total_floors = rng.int(3, 5);
      p.floor = rng.int(0, p.total_floors - 1);
      p.furnishing = rng.pick(["unfurnished", "unfurnished", "semi"] as const);
      p.highlights = rng.sample(VALUE_HIGHLIGHTS, 3);
      p.is_new_project = false;
    }
    if (sp.furnishing) p.furnishing = rng.pick(list(sp.furnishing)) as Property["furnishing"];
    if (sp.tenant && !commercial) p.tenant_pref = sp.tenant as Property["tenant_pref"];
    if (sp.bachelors && p.tenant_pref === "family") p.tenant_pref = "any";
    if (sp.deposit) p.deposit_months = Math.min(p.deposit_months, Number(sp.deposit));
    if (sp.available && p.available_from > sp.available) p.available_from = sp.available;
    if (sp.newproject && intent === "sale") { p.is_new_project = true; p.age_years = 0; }
    if (intent === "sale") { p.maintenance = 0; p.deposit_months = 0; }
    else p.maintenance = rng.round(p.area_sqft * rng.float(2, 4.5), 100);

    // name, title, address, copy
    let name = commercial ? rng.pick(OFFICE_NAMES) : rng.pick(SOCIETIES);
    for (let t = 0; t < 6 && usedNames.has(name); t++) name = commercial ? rng.pick(OFFICE_NAMES) : rng.pick(SOCIETIES);
    usedNames.add(name);
    const catWord: Record<Category, string> = {
      apartment: `${bhk} BHK apartment`, villa: `${bhk} BHK villa`, independent_house: `${bhk} BHK independent house`,
      pg: bhk > 1 ? `PG · ${bhk}-sharing room` : "PG private room", coliving: bhk > 1 ? `Co-living · ${bhk}-sharing suite` : "Co-living private suite",
      office: "Managed office floor", coworking: "Coworking desks", retail: "High-street retail space",
    };
    p.title = `${catWord[category]} · ${name}`;
    p.slug = `${slugify(p.title)}-${loc.slug}-${p.id.slice(0, 6)}`;
    p.address = commercial || category === "apartment"
      ? `${name}, ${ordinal(rng.int(1, 18))} Main Road, ${loc.name}, Bengaluru`
      : `#${rng.int(12, 980)}, ${ordinal(rng.int(1, 40))} Cross, ${ordinal(rng.int(1, 12))} Main, ${loc.name}, Bengaluru`;
    p.description = describe(rng, category, intent, loc, bhk, p.furnishing);
    if (value) p.description += " Priced below the area average because it's an older, low-rise building — the trade-offs are all in the verified facts below.";

    // trust signals: everything filled in is recently verified and freshly re-confirmed
    p.status = "live";
    p.verified_at = iso(-rng.int(2, 40));
    p.last_confirmed_at = iso(-rng.float(0, 3));
    p.created_at = iso(-rng.int(4, 75));
    p.updated_at = iso(-rng.float(0, 2));
    p.view_count = rng.int(60, 1900);

    const metrics = makeMetrics(rng, p, loc, iso).map((m) => {
      const verified = m.value !== null && rng.bool(0.95); // you can't verify a fact nobody shared
      return { ...m, verified, verified_by: verified ? "Every Space field team" : null, verified_at: verified ? iso(-rng.int(1, 30)) : null };
    });
    const amenities = commercial ? ["cafe"] : rng.bool(0.65) ? rng.sample(["gym", "pool", "lobby", "yoga"], rng.int(1, 3)) : [];
    if (!commercial && sp.pool && !amenities.includes("pool")) amenities.push("pool");
    if (!commercial && sp.gym && !amenities.includes("gym")) amenities.push("gym");
    makeConsistent(rng, p, metrics, amenities, loc);
    // then whatever the search asked for wins
    for (const [k, fn] of Object.entries(METRIC_OVERRIDES)) {
      if (!sp[k]) continue;
      for (const [mk, mv] of Object.entries(fn(sp[k]!))) {
        const row = metrics.find((m) => m.key === mk);
        if (row) Object.assign(row, { value: mv, verified: true, verified_by: "Every Space field team", verified_at: iso(-rng.int(1, 20)) });
        else metrics.push({ property_id: p.id, key: mk, value: mv, verified: true, verified_by: "Every Space field team", verified_at: iso(-rng.int(1, 20)) });
      }
    }

    let media = makeMedia(rng, p, iso, PHOTO_POOL);
    for (let t = 0; t < 5 && usedCovers.has(media[0]!.url); t++) media = makeMedia(rng, p, iso, PHOTO_POOL);
    usedCovers.add(media[0]!.url);

    const { plan, scenes } = buildPlanAndTour({
      propertyId: p.id, template: templateFor(category, bhk), areaSqft: p.area_sqft,
      pick: (a) => rng.pick(a), uuid: () => rng.uuid(), amenities, capturedAt: iso(-rng.int(2, 20)),
    });
    const reviews = Array.from({ length: rng.int(1, 4) }, () => makeReview(rng, p, iso));
    bundles.push({
      property: p, metrics, media, plan: plan as FloorPlan, scenes: scenes as TourScene[],
      slots: makeSlots(rng, p.id), reviews, updates: p.is_new_project ? makeUpdates(rng, p, iso) : [],
    });
  }
  if (!bundles.length) return 0;

  // Already saved by an earlier identical search? Nothing to do.
  const existing = await db.select("properties", { in: { id: bundles.map((b) => b.property.id) } });
  const fresh = bundles.filter((b) => !existing.some((e) => e.id === b.property.id && e.status === "live"));
  if (!fresh.length) return 0;

  await db.upsert("properties", fresh.map((b) => b.property), ["id"]);
  await db.upsert("property_metrics", fresh.flatMap((b) => b.metrics), ["property_id", "key"]);
  await db.upsert("property_media", fresh.flatMap((b) => b.media), ["id"]);
  await db.upsert("tour_scenes", fresh.flatMap((b) => b.scenes), ["id"]);
  await db.upsert("floor_plans", fresh.map((b) => b.plan), ["property_id"]);
  await db.upsert("visit_slots", fresh.flatMap((b) => b.slots), ["id"]);
  await db.upsert("reviews", fresh.flatMap((b) => b.reviews), ["id"]);
  const updates = fresh.flatMap((b) => b.updates);
  if (updates.length) await db.upsert("project_updates", updates, ["id"]);
  return fresh.length;
}

/**
 * The seed draws most facts independently; on a single listing that can read as fake ("pool" in the
 * 360° tour but "Swimming pool: No"). Make the facts on a generated home agree with each other.
 */
function makeConsistent(rng: Rng, p: Property, metrics: PropertyMetric[], amenities: string[], loc: Locality) {
  const set = (key: string, value: PropertyMetric["value"]) => {
    const row = metrics.find((m) => m.key === key);
    if (row) row.value = value;
  };
  const get = (key: string) => metrics.find((m) => m.key === key)?.value;
  if (COMMERCIAL.includes(p.category)) return;
  const house = p.category === "independent_house" || p.category === "villa";

  set("swimming_pool", amenities.includes("pool"));
  set("gym", amenities.includes("gym") || (get("gym") === true && !house));
  if (amenities.includes("pool") || amenities.includes("gym")) set("clubhouse", true);
  set("modular_kitchen", p.furnishing !== "unfurnished");
  set("chimney", p.furnishing !== "unfurnished" && rng.bool(0.8));
  set("fridge", p.furnishing === "furnished");
  set("washing_machine", p.furnishing === "furnished" || (p.furnishing === "semi" && rng.bool(0.4)));
  set("wardrobes", p.furnishing === "unfurnished" ? 0 : Math.max(1, p.bhk));
  set("ac_rooms", p.furnishing === "furnished" ? rng.int(1, Math.max(1, p.bhk)) : 0);
  set("construction_year", 2026 - p.age_years);
  set("lifts", p.total_floors > 4 ? Math.max(1, Math.min(4, Math.round(p.total_floors / 6))) : p.total_floors > 2 ? rng.int(0, 1) : 0);
  set("stretcher_lift", p.total_floors > 6);
  set("cctv", !house || rng.bool(0.4));
  set("seepage", p.age_years > 12 && rng.bool(0.25));

  const pool = amenities.includes("pool");
  if (house) {
    set("units_in_society", p.category === "villa" ? rng.int(40, 220) : 1);
    set("gated", p.category === "villa");
  } else {
    // amenity-heavy towers are big societies; a 4-floor walk-up is not
    set("units_in_society", pool ? rng.int(180, 1100) : p.total_floors > 8 ? rng.int(80, 400) : rng.int(12, 60));
    if (pool || p.total_floors > 8) set("gated", true);
    set("security_24x7", get("gated") === true || rng.bool(0.5));
  }
  if (!pool && !amenities.includes("gym")) set("sports_courts", get("units_in_society") && Number(get("units_in_society")) > 150 ? "Badminton" : "None");

  // highlights must be true of this home
  const hl = new Set(p.highlights);
  if (hl.has("Gated society")) set("gated", true);
  if (hl.has("Pet friendly")) set("pets_allowed", true);
  if (hl.has("Bachelors welcome")) set("bachelors_allowed", true);
  if (hl.has("Full power backup")) { set("power_backup", "Full DG backup"); set("dg_backup_pct", 100); }
  if (hl.has("Cauvery water")) { const src = String(get("water_source") ?? ""); if (!src.includes("Cauvery")) set("water_source", "Cauvery + Borewell"); }
  if (hl.has("Modular kitchen")) set("modular_kitchen", true);
  if (hl.has("Lake view")) set("balcony_view", "Lake");
  if (hl.has("Kids' play area")) set("kids_play_area", true);
  if (hl.has("Metro walkable") && !(loc.metro_station && loc.metro_km <= 1.5)) p.highlights = p.highlights.map((h) => (h === "Metro walkable" ? "Close to bus stop" : h));
  if (hl.has("East facing")) p.facing = "East";
  if (hl.has("Newly painted") && p.age_years === 0) p.highlights = p.highlights.map((h) => (h === "Newly painted" ? "Quiet street" : h));
  if (get("power_backup") !== "Full DG backup" && get("dg_backup_pct") === 100) set("dg_backup_pct", get("power_backup") === "None" ? 0 : 40);
  if (get("water_24x7") === true) set("water_supply_hours", 24);
  else if (get("water_supply_hours") === 24) set("water_24x7", true);
  if (p.tenant_pref === "family") set("bachelors_allowed", false);
  if (p.tenant_pref === "bachelors" || p.tenant_pref === "women") set("bachelors_allowed", true);
}

type Bundle = {
  property: Property;
  metrics: PropertyMetric[];
  media: ReturnType<typeof makeMedia>;
  plan: FloorPlan;
  scenes: TourScene[];
  slots: ReturnType<typeof makeSlots>;
  reviews: ReturnType<typeof makeReview>[];
  updates: ReturnType<typeof makeUpdates>;
};
