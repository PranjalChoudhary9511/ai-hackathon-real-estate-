import "server-only";
import { after } from "next/server";
import { notifyNewListing } from "@/lib/alerts";
import { db, nowIso, one } from "@/lib/db";
import { LOCALITIES } from "@/data/localities";
import { completeness } from "@/lib/data/seller";
import { allVisits } from "@/lib/data/visits";
import { METRIC_BY_KEY } from "@/lib/metrics/definitions";
import type { Profile } from "@/lib/types";

export async function adminOverview() {
  const [pending, kyc, visits, liveProps] = await Promise.all([
    db.select("properties", { eq: { status: "pending_review" }, order: { col: "updated_at", asc: false } }),
    db.select("kyc_verifications", { eq: { status: "pending" }, order: { col: "created_at", asc: false } }),
    allVisits(),
    db.select("properties", { eq: { status: "live" }, order: { col: "updated_at", asc: false } }),
  ]);
  const ids = pending.map((p) => p.id);
  const [metrics, media, scenes, slots, plans] = ids.length
    ? await Promise.all([
        db.select("property_metrics", { in: { property_id: ids } }),
        db.select("property_media", { in: { property_id: ids } }),
        db.select("tour_scenes", { in: { property_id: ids } }),
        db.select("visit_slots", { in: { property_id: ids } }),
        db.select("floor_plans", { in: { property_id: ids } }),
      ])
    : [[], [], [], [], []];
  const ownerIds = [...new Set([...pending.map((p) => p.owner_id), ...kyc.map((k) => k.user_id)])];
  const owners = ownerIds.length ? await db.select("profiles", { in: { id: ownerIds } }) : [];

  const queue = pending.map((p) => {
    const by = <T extends { property_id: string }>(arr: T[]) => arr.filter((x) => x.property_id === p.id);
    const owner = owners.find((o) => o.id === p.owner_id);
    return {
      property: p,
      locality: LOCALITIES.find((l) => l.id === p.locality_id)?.name ?? "",
      photos: by(media).filter((m) => m.kind === "photo").map((m) => m.url).slice(0, 4),
      scenes: by(scenes).length,
      completeness: completeness(p, { metrics: by(metrics), media: by(media), scenes: by(scenes), slots: by(slots), planRooms: plans.find((x) => x.property_id === p.id)?.rooms.length ?? 0 }),
      owner: owner ? { name: owner.full_name, kyc: owner.kyc_status, avatar: owner.avatar_url } : null,
    };
  });
  const kycQueue = kyc.map((k) => ({ kyc: k, profile: owners.find((o) => o.id === k.user_id) ?? null }));
  const upcoming = visits.filter((v) => ["requested", "confirmed", "rescheduled"].includes(v.visit.status) && new Date(v.visit.starts_at).getTime() > Date.now() - 3600000);
  return {
    queue,
    kycQueue,
    visits: upcoming,
    verifiable: liveProps.slice(0, 60).map((p) => ({ id: p.id, title: p.title, locality: LOCALITIES.find((l) => l.id === p.locality_id)?.name ?? "" })),
  };
}

export async function listingMetrics(propertyId: string) {
  const p = await one("properties", { id: propertyId });
  if (!p) return null;
  const metrics = await db.select("property_metrics", { eq: { property_id: propertyId } });
  return {
    property: { id: p.id, title: p.title, slug: p.slug },
    metrics: metrics
      .map((m) => ({ ...m, def: METRIC_BY_KEY[m.key] ?? null }))
      .filter((m) => m.def)
      .sort((a, b) => (a.def!.group + a.def!.label).localeCompare(b.def!.group + b.def!.label)),
  };
}

export async function reviewListing(admin: Profile, id: string, decision: "approve" | "reject", reason?: string) {
  if (!admin.roles.includes("admin")) return { error: "Not allowed." };
  const p = await one("properties", { id });
  if (!p) return { error: "Listing not found." };
  if (decision === "approve") {
    await db.update("properties", { id }, { status: "live", verified_at: nowIso(), last_confirmed_at: nowIso(), reject_reason: null, updated_at: nowIso() });
    // New verified home → email matching alerts once the response is sent.
    if (p.status !== "live") after(() => notifyNewListing(id));
  }
  else await db.update("properties", { id }, { status: "rejected", reject_reason: (reason || "Needs more information").slice(0, 300), updated_at: nowIso() });
  return {};
}

export async function verifyMetrics(admin: Profile, propertyId: string, keys: string[], verified: boolean) {
  if (!admin.roles.includes("admin")) return { error: "Not allowed." };
  for (const key of keys)
    await db.update("property_metrics", { property_id: propertyId, key }, verified ? { verified: true, verified_by: "Basera field team", verified_at: nowIso() } : { verified: false, verified_by: null, verified_at: null });
  return {};
}

export async function decideKyc(admin: Profile, kycId: string, decision: "verified" | "rejected") {
  if (!admin.roles.includes("admin")) return { error: "Not allowed." };
  const k = await one("kyc_verifications", { id: kycId });
  if (!k) return { error: "Not found." };
  await db.update("kyc_verifications", { id: kycId }, { status: decision, verified_at: decision === "verified" ? nowIso() : null });
  await db.update("profiles", { id: k.user_id }, { kyc_status: decision });
  return {};
}
