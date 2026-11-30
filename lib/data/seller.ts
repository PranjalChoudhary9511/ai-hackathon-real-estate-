import "server-only";
import { after } from "next/server";
import { notifyNewListing } from "@/lib/alerts";
import { db, newId, nowIso, one } from "@/lib/db";
import { LOCALITIES } from "@/data/localities";
import { buildPlanAndTour, FLOORPLAN_TEMPLATES, linkScenes, templateFor } from "@/lib/floorplans";
import { metricsFor } from "@/lib/metrics/definitions";
import type { FloorRoom, Profile, Property, PropertyMedia, PropertyMetric, TourScene, VisitSlot } from "@/lib/types";
import { CATEGORY_LABEL, slugify } from "@/lib/utils";

export const WIZARD_STEPS = [
  { n: 1, title: "Intent & type", short: "Type" },
  { n: 2, title: "Location", short: "Location" },
  { n: 3, title: "Details & pricing", short: "Details" },
  { n: 4, title: "Verified metrics", short: "Metrics" },
  { n: 5, title: "Photos, 360° & floor plan", short: "Media" },
  { n: 6, title: "Visit slots", short: "Visits" },
  { n: 7, title: "Preview & submit", short: "Submit" },
] as const;

/** Returns the property if `user` may edit it (owner or admin). */
export async function getEditable(user: Profile, id: string) {
  const p = await one("properties", { id });
  if (!p) return null;
  if (p.owner_id !== user.id && !user.roles.includes("admin")) return null;
  return p;
}

export async function createDraft(user: Profile) {
  const loc = LOCALITIES.find((l) => l.slug === "koramangala")!;
  const id = newId();
  const p: Property = {
    id, owner_id: user.id, slug: `draft-${id.slice(0, 8)}`, title: "", intent: "rent", category: "apartment", locality_id: loc.id,
    address: "", lat: loc.lat, lng: loc.lng, price: 0, deposit_months: 2, maintenance: 0, area_sqft: 0, bhk: 2, bathrooms: 2, balconies: 1,
    floor: 1, total_floors: 4, furnishing: "semi", facing: "East", age_years: 0, available_from: nowIso().slice(0, 10), tenant_pref: "any",
    seats: null, rera_id: null, khata: null, status: "draft", reject_reason: null, verified_at: null, last_confirmed_at: null, cover_url: "",
    description: "", highlights: [], view_count: 0, is_new_project: false, wizard_step: 1, created_at: nowIso(), updated_at: nowIso(),
  };
  await db.insert("properties", p);
  return p;
}

export function autoTitle(p: Pick<Property, "category" | "bhk" | "locality_id" | "seats">) {
  const loc = LOCALITIES.find((l) => l.id === p.locality_id)?.name ?? "Bengaluru";
  if (p.category === "coworking") return `Coworking${p.seats ? ` · ${p.seats} seats` : ""} in ${loc}`;
  if (["office", "retail"].includes(p.category)) return `${CATEGORY_LABEL[p.category]} space in ${loc}`;
  if (["pg", "coliving"].includes(p.category)) return `${CATEGORY_LABEL[p.category]} room in ${loc}`;
  return `${p.bhk} BHK ${CATEGORY_LABEL[p.category]!.toLowerCase()} in ${loc}`;
}

export async function updateProperty(user: Profile, id: string, patch: Partial<Property>) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  // never allow these to be set from the wizard
  delete patch.owner_id;
  delete patch.status;
  delete patch.verified_at;
  delete patch.view_count;
  const merged = { ...p, ...patch };
  // Keep auto-generated titles in sync with details (e.g. locality change) unless the owner wrote their own.
  const looksAuto = (t: string) => LOCALITIES.some((l) => t === autoTitle({ ...p, locality_id: l.id }));
  if (!merged.title?.trim() || looksAuto(merged.title)) merged.title = autoTitle(merged);
  const loc = LOCALITIES.find((l) => l.id === merged.locality_id);
  const base = slugify(merged.title);
  const locSlug = loc?.slug ?? "bengaluru";
  const slug = `${base.endsWith(locSlug) ? base : `${base}-${locSlug}`}-${p.id.slice(0, 6)}`;
  const [updated] = await db.update("properties", { id }, { ...patch, title: merged.title, slug, updated_at: nowIso() });
  return { property: updated };
}

export async function wizardData(id: string) {
  const [metrics, media, scenes, plan, slots] = await Promise.all([
    db.select("property_metrics", { eq: { property_id: id } }),
    db.select("property_media", { eq: { property_id: id }, order: { col: "sort" } }),
    db.select("tour_scenes", { eq: { property_id: id }, order: { col: "sort" } }),
    one("floor_plans", { property_id: id }),
    db.select("visit_slots", { eq: { property_id: id } }),
  ]);
  return { metrics, media, scenes, plan, slots };
}

/* ── metrics ── */
export async function saveMetrics(user: Profile, id: string, values: Record<string, PropertyMetric["value"]>) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const allowed = new Set(metricsFor(p.category).map((m) => m.key));
  const rows: PropertyMetric[] = Object.entries(values)
    .filter(([k, v]) => allowed.has(k) && v !== undefined)
    .map(([key, value]) => ({ property_id: id, key, value: value === "" ? null : value, verified: false, verified_by: null, verified_at: null }));
  if (rows.length) await db.upsert("property_metrics", rows, ["property_id", "key"]);
  return { saved: rows.length };
}

/** Sensible locality-based defaults so owners only correct what's different. */
export function localityDefaults(p: Property): Record<string, PropertyMetric["value"]> {
  const loc = LOCALITIES.find((l) => l.id === p.locality_id);
  if (!loc) return {};
  const good = loc.water_score >= 7;
  return {
    water_source: good ? "Cauvery (BWSSB)" : "Borewell + Tanker",
    water_supply_hours: good ? 24 : 8,
    water_24x7: good,
    cauvery_stage_v: good,
    tanker_cost_month: good ? 0 : 2500,
    power_cuts_month: Math.max(0, 10 - loc.power_score),
    power_backup: "Lifts & common areas",
    flood_risk: loc.flood_risk[0]!.toUpperCase() + loc.flood_risk.slice(1),
    waterlogging_history: loc.flood_risk === "high",
    aqi_avg: loc.aqi,
    metro_walk_min: loc.metro_station ? Math.round((loc.metro_km * 60) / 4.8) : null,
    deposit_months: p.deposit_months,
    maintenance_month: p.maintenance,
    brokerage: "Zero brokerage",
    earthquake_zone: "Zone II",
    bbmp_limits: true,
    garbage_collection: true,
  };
}

/* ── media ── */
export async function addMedia(user: Profile, id: string, items: { url: string; kind: PropertyMedia["kind"]; room?: string | null }[]) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const existing = await db.select("property_media", { eq: { property_id: id } });
  const rows: PropertyMedia[] = items.map((it, i) => ({
    id: newId(), property_id: id, kind: it.kind, url: it.url, room: it.room ?? null, is_representative: false, captured_at: nowIso(),
    ai_tags: null, quality: null, sort: existing.length + i, created_at: nowIso(),
  }));
  await db.insert("property_media", rows);
  if (!p.cover_url && rows[0] && rows[0].kind === "photo") await db.update("properties", { id }, { cover_url: rows[0].url });
  return { media: rows };
}

export async function mediaAction(user: Profile, id: string, mediaId: string, action: "delete" | "cover" | "representative" | "up" | "down") {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const media = await db.select("property_media", { eq: { property_id: id }, order: { col: "sort" } });
  const m = media.find((x) => x.id === mediaId);
  if (!m) return { error: "Photo not found." };
  if (action === "delete") {
    await db.remove("property_media", { id: mediaId });
    if (p.cover_url === m.url) await db.update("properties", { id }, { cover_url: media.find((x) => x.id !== mediaId && x.kind === "photo")?.url ?? "" });
  } else if (action === "cover") {
    await db.update("properties", { id }, { cover_url: m.url });
    // move to front
    const ordered = [m, ...media.filter((x) => x.id !== mediaId)];
    await Promise.all(ordered.map((x, i) => db.update("property_media", { id: x.id }, { sort: i })));
  } else if (action === "representative") {
    await db.update("property_media", { id: mediaId }, { is_representative: !m.is_representative });
  } else {
    const i = media.indexOf(m);
    const j = action === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= media.length) return {};
    const other = media[j]!;
    await db.update("property_media", { id: m.id }, { sort: other.sort });
    await db.update("property_media", { id: other.id }, { sort: m.sort });
  }
  return {};
}

/* ── 360 tour & floor plan ── */
export async function applySampleTour(user: Profile, id: string, template?: string) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const tpl = template && FLOORPLAN_TEMPLATES[template] ? template : templateFor(p.category, p.bhk);
  let seed = 0;
  const { plan, scenes } = buildPlanAndTour({
    propertyId: id, template: tpl, areaSqft: p.area_sqft || 1000,
    pick: (a) => a[(seed++ * 7 + p.id.charCodeAt(0)) % a.length]!, uuid: newId,
    amenities: ["office", "coworking"].includes(p.category) ? ["cafe"] : ["gym", "lobby"], capturedAt: nowIso(),
  });
  await db.remove("tour_scenes", { property_id: id });
  await db.insert("tour_scenes", scenes as TourScene[]);
  await db.upsert("floor_plans", plan, ["property_id"]);
  return { scenes: scenes.length };
}

export async function addPanorama(user: Profile, id: string, url: string, room: string) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const scenes = await db.select("tour_scenes", { eq: { property_id: id }, order: { col: "sort" } });
  const scene: TourScene = { id: newId(), property_id: id, room: room || `Room ${scenes.length + 1}`, pano_url: url, thumb_url: url, initial_yaw: 0, links: [], captured_at: nowIso(), sort: scenes.length };
  const all = linkScenes([...scenes, scene]);
  await db.remove("tour_scenes", { property_id: id });
  await db.insert("tour_scenes", all);
  // attach to a floor-plan room with the same name if present
  const plan = await one("floor_plans", { property_id: id });
  if (plan) {
    const rooms = plan.rooms.map((r) => (r.name.toLowerCase() === scene.room.toLowerCase() ? { ...r, scene_id: scene.id } : r));
    await db.upsert("floor_plans", { ...plan, rooms }, ["property_id"]);
  }
  return { scene };
}

export async function deleteScene(user: Profile, id: string, sceneId: string) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const rest = (await db.select("tour_scenes", { eq: { property_id: id }, order: { col: "sort" } })).filter((s) => s.id !== sceneId).map((s, i) => ({ ...s, sort: i }));
  await db.remove("tour_scenes", { property_id: id });
  if (rest.length) await db.insert("tour_scenes", linkScenes(rest));
  return {};
}

export async function saveFloorPlan(user: Profile, id: string, template: string, names: Record<string, string>) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const tpl = FLOORPLAN_TEMPLATES[template];
  if (!tpl) return { error: "Unknown template." };
  const scenes = await db.select("tour_scenes", { eq: { property_id: id } });
  const totalGrid = tpl.rooms.reduce((s, r) => s + r.w * r.h, 0);
  const rooms: FloorRoom[] = tpl.rooms.map((r) => {
    const name = (names[r.id] ?? r.name).trim() || r.name;
    const scene = scenes.find((s) => s.room.toLowerCase() === name.toLowerCase()) ?? scenes.find((s) => s.room.toLowerCase() === r.name.toLowerCase());
    return { ...r, name, area_sqft: Math.round((r.w * r.h * (p.area_sqft || 1000)) / totalGrid), scene_id: scene?.id ?? null };
  });
  await db.upsert("floor_plans", { property_id: id, width: 100, height: tpl.height, rooms }, ["property_id"]);
  return {};
}

/* ── visit slots ── */
export async function replaceSlots(user: Profile, id: string, slots: Omit<VisitSlot, "id" | "property_id">[]) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  const clean = slots.filter((s) => s.weekday >= 0 && s.weekday <= 6 && /^\d\d:\d\d$/.test(s.start_time) && /^\d\d:\d\d$/.test(s.end_time) && s.start_time < s.end_time);
  await db.remove("visit_slots", { property_id: id });
  if (clean.length) await db.insert("visit_slots", clean.map((s) => ({ ...s, id: newId(), property_id: id })));
  return { count: clean.length };
}

/* ── completeness ── */
export function completeness(p: Property, d: { metrics: PropertyMetric[]; media: PropertyMedia[]; scenes: TourScene[]; slots: VisitSlot[]; planRooms?: number }) {
  const defs = metricsFor(p.category);
  const filled = d.metrics.filter((m) => m.value !== null && m.value !== "").length;
  const photos = d.media.filter((m) => m.kind === "photo");
  const rooms = new Set(photos.map((m) => (m.ai_tags?.room ?? m.room ?? "").toLowerCase()));
  const home = !["office", "coworking", "retail"].includes(p.category);
  const needRooms = home ? ["living room", "kitchen", "bedroom", "bathroom"] : ["workspace", "meeting room"];
  const missingRooms = needRooms.filter((r) => ![...rooms].some((x) => x.includes(r.split(" ")[0]!)));
  const checks = [
    { label: "Price set", ok: p.price > 0, weight: 12 },
    { label: "Area & layout", ok: p.area_sqft > 0, weight: 8 },
    { label: "Address & map pin", ok: !!p.address.trim(), weight: 8 },
    { label: "Description", ok: p.description.trim().length >= 60, weight: 6 },
    { label: `Metrics answered (${filled}/${defs.length})`, ok: filled >= defs.length * 0.6, weight: Math.round(26 * Math.min(1, filled / Math.max(1, defs.length * 0.6))), partial: true },
    { label: "At least 5 photos", ok: photos.length >= 5, weight: 12 },
    { label: missingRooms.length ? `Missing photos: ${missingRooms.join(", ")}` : "All key rooms photographed", ok: !missingRooms.length, weight: 6 },
    { label: "360° tour", ok: d.scenes.length >= 2, weight: 12 },
    { label: "Floor plan", ok: (d.planRooms ?? 0) > 0, weight: 4 },
    { label: "Visit slots", ok: d.slots.length > 0, weight: 6 },
  ];
  const score = Math.min(100, checks.reduce((s, c) => s + (c.partial ? c.weight : c.ok ? c.weight : 0), 0));
  return { score, checks, missingRooms, filled, total: defs.length };
}

export async function submitForReview(user: Profile, id: string) {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  if (p.price <= 0 || !p.address.trim()) return { error: "Add a price and address before submitting." };
  const photos = await db.select("property_media", { eq: { property_id: id, kind: "photo" } });
  if (!photos.length && !p.cover_url) return { error: "Add at least one photo before submitting." };
  await db.update("properties", { id }, { status: "pending_review", reject_reason: null, wizard_step: 7, updated_at: nowIso() });
  return {};
}

/* ── dashboard ── */
export async function sellerOverview(userId: string) {
  const props = await db.select("properties", { eq: { owner_id: userId }, order: { col: "updated_at", asc: false } });
  const ids = props.map((p) => p.id);
  if (!ids.length) return { listings: [], leads: [], totals: { live: 0, pending: 0, views: 0, visits: 0, leads: 0 } };
  const [metrics, media, scenes, slots, visits, convs, plans] = await Promise.all([
    db.select("property_metrics", { in: { property_id: ids } }),
    db.select("property_media", { in: { property_id: ids } }),
    db.select("tour_scenes", { in: { property_id: ids } }),
    db.select("visit_slots", { in: { property_id: ids } }),
    db.select("visits", { in: { property_id: ids } }),
    db.select("conversations", { eq: { kind: "property" }, in: { property_id: ids } }),
    db.select("floor_plans", { in: { property_id: ids } }),
  ]);
  const listings = props.map((p) => {
    const by = <T extends { property_id: string }>(arr: T[]) => arr.filter((x) => x.property_id === p.id);
    const c = completeness(p, { metrics: by(metrics), media: by(media), scenes: by(scenes), slots: by(slots), planRooms: plans.find((x) => x.property_id === p.id)?.rooms.length ?? 0 });
    const v = by(visits);
    const loc = LOCALITIES.find((l) => l.id === p.locality_id);
    return {
      property: p,
      locality: loc?.name ?? "",
      photo: p.cover_url || by(media).find((m) => m.kind === "photo")?.url || "",
      completeness: c.score,
      visits: v.length,
      pendingVisits: v.filter((x) => x.status === "requested").length,
      leads: convs.filter((x) => x.property_id === p.id).length,
    };
  });
  const people = convs.length ? await db.select("profiles", { in: { id: [...new Set(convs.flatMap((c) => c.participants))] } }) : [];
  const leads = convs
    .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))
    .map((c) => {
      const other = people.find((x) => x.id !== userId && c.participants.includes(x.id));
      return { id: c.id, at: c.last_message_at, property: props.find((p) => p.id === c.property_id)?.title ?? "", name: other?.full_name ?? "Seeker", avatar: other?.avatar_url ?? null };
    });
  return {
    listings,
    leads,
    totals: {
      live: props.filter((p) => p.status === "live").length,
      pending: props.filter((p) => p.status === "pending_review").length,
      views: props.reduce((s, p) => s + p.view_count, 0),
      visits: visits.filter((v) => v.status === "requested").length,
      leads: convs.length,
    },
  };
}

export async function setListingStatus(user: Profile, id: string, action: "rented" | "sold" | "archived" | "relist" | "reconfirm" | "delete") {
  const p = await getEditable(user, id);
  if (!p) return { error: "Not allowed." };
  if (action === "delete") {
    for (const t of ["property_metrics", "property_media", "tour_scenes", "floor_plans", "visit_slots", "visits", "favorites", "reviews", "project_updates"] as const)
      await db.remove(t, { property_id: id });
    await db.remove("properties", { id });
    return {};
  }
  if (action === "reconfirm") {
    await db.update("properties", { id }, { last_confirmed_at: nowIso() });
    return {};
  }
  if (action === "relist") {
    // previously-approved listings go straight back live; others go to review
    await db.update("properties", { id }, { status: p.verified_at ? "live" : "pending_review", last_confirmed_at: nowIso(), updated_at: nowIso() });
    if (p.verified_at && p.status !== "live") after(() => notifyNewListing(id));
    return {};
  }
  await db.update("properties", { id }, { status: action, updated_at: nowIso() });
  return {};
}
