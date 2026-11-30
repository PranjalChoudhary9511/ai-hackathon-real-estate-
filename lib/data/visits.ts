import "server-only";
import { db, newId, nowIso, one } from "@/lib/db";
import { toCards } from "@/lib/data/properties";
import type { Profile, Visit, VisitStatus } from "@/lib/types";

export interface VisitRow {
  visit: Visit;
  property: { id: string; slug: string; title: string; photo: string; locality: string; owner_id: string };
  seeker: { id: string; full_name: string; avatar_url: string | null };
}

async function hydrate(visits: Visit[]): Promise<VisitRow[]> {
  if (!visits.length) return [];
  const pids = [...new Set(visits.map((v) => v.property_id))];
  const sids = [...new Set(visits.map((v) => v.seeker_id))];
  const [props, people] = await Promise.all([db.select("properties", { in: { id: pids } }), db.select("profiles", { in: { id: sids } })]);
  const cards = await toCards(props);
  return visits
    .map((v) => {
      const p = props.find((x) => x.id === v.property_id);
      const c = cards.find((x) => x.id === v.property_id);
      const s = people.find((x) => x.id === v.seeker_id);
      if (!p || !c) return null;
      return {
        visit: v,
        property: { id: p.id, slug: p.slug, title: p.title, photo: c.photos[0] ?? p.cover_url, locality: c.locality.name, owner_id: p.owner_id },
        seeker: { id: s?.id ?? v.seeker_id, full_name: s?.full_name ?? "Every Space user", avatar_url: s?.avatar_url ?? null },
      };
    })
    .filter(Boolean) as VisitRow[];
}

/** Weekday + HH:mm in Bangalore time, independent of the server's timezone. */
export function istParts(d: Date) {
  const ist = new Date(d.getTime() + 330 * 60000);
  return { weekday: ist.getUTCDay(), hhmm: `${String(ist.getUTCHours()).padStart(2, "0")}:${String(ist.getUTCMinutes()).padStart(2, "0")}` };
}

export async function visitsForSeeker(userId: string) {
  const v = await db.select("visits", { eq: { seeker_id: userId }, order: { col: "starts_at" } });
  return hydrate(v);
}

export async function visitsForOwner(ownerId: string) {
  const props = await db.select("properties", { eq: { owner_id: ownerId } });
  if (!props.length) return [];
  const v = await db.select("visits", { in: { property_id: props.map((p) => p.id) }, order: { col: "starts_at" } });
  return hydrate(v);
}

export async function allVisits() {
  return hydrate(await db.select("visits", { order: { col: "starts_at" } }));
}

/** Book a visit. Validates the slot falls inside the owner's weekly availability and isn't double-booked. */
export async function createVisit(user: Profile, input: { propertyId: string; startsAt: string; mode: Visit["mode"]; partySize: number; notes: string }) {
  const property = await one("properties", { id: input.propertyId });
  if (!property || property.status !== "live") return { error: "This listing is not open for visits." };
  if (property.owner_id === user.id) return { error: "You can't book a visit to your own listing." };
  const start = new Date(input.startsAt);
  if (Number.isNaN(start.getTime()) || start.getTime() < Date.now()) return { error: "Pick a time in the future." };
  const slots = await db.select("visit_slots", { eq: { property_id: property.id } });
  const { weekday, hhmm } = istParts(start);
  const ok = slots.some((s) => s.weekday === weekday && hhmm >= s.start_time && hhmm < s.end_time);
  if (!ok) return { error: "That time is outside the owner's visiting hours." };
  const clash = (await db.select("visits", { eq: { property_id: property.id, starts_at: start.toISOString() } })).some((v) => v.status !== "cancelled");
  if (clash) return { error: "Someone just booked that slot — pick another." };
  const mine = (await db.select("visits", { eq: { property_id: property.id, seeker_id: user.id } })).find((v) => ["requested", "confirmed", "rescheduled"].includes(v.status));
  if (mine) return { error: "You already have an upcoming visit here — reschedule it from your dashboard." };
  const visit: Visit = {
    id: newId(), property_id: property.id, seeker_id: user.id, starts_at: start.toISOString(), mode: input.mode, status: "requested",
    party_size: Math.max(1, Math.min(8, input.partySize || 1)), notes: input.notes.slice(0, 500), proposed_at: null, assigned_agent: null, created_at: nowIso(), updated_at: nowIso(),
  };
  await db.insert("visits", visit);
  return { visit };
}

/** Taken slot start times for a property (ISO) so the picker can grey them out. */
export async function takenSlots(propertyId: string) {
  return (await db.select("visits", { eq: { property_id: propertyId } })).filter((v) => v.status !== "cancelled").map((v) => v.starts_at);
}

/**
 * Status transitions with authorization:
 *  - owner/admin: confirm, propose new time (rescheduled), complete, cancel
 *  - seeker: cancel, accept a proposed time (→ confirmed), or move time (→ requested)
 */
export async function updateVisit(actor: Profile, visitId: string, action: { status: VisitStatus; startsAt?: string; agent?: string }) {
  const v = await one("visits", { id: visitId });
  if (!v) return { error: "Visit not found." };
  const property = await one("properties", { id: v.property_id });
  const isOwner = property?.owner_id === actor.id;
  const isAdmin = actor.roles.includes("admin");
  const isSeeker = v.seeker_id === actor.id;
  if (!isOwner && !isAdmin && !isSeeker) return { error: "Not allowed." };

  const patch: Partial<Visit> = { updated_at: nowIso() };
  switch (action.status) {
    case "confirmed":
      if (isSeeker && v.status !== "rescheduled") return { error: "Only the owner can confirm." };
      if (v.status === "rescheduled" && v.proposed_at) {
        patch.starts_at = v.proposed_at;
        patch.proposed_at = null;
      }
      patch.status = "confirmed";
      if (action.agent) patch.assigned_agent = action.agent;
      break;
    case "rescheduled":
      if (!action.startsAt) return { error: "Pick a new time." };
      if (isSeeker) {
        patch.starts_at = new Date(action.startsAt).toISOString();
        patch.status = "requested";
      } else {
        patch.proposed_at = new Date(action.startsAt).toISOString();
        patch.status = "rescheduled";
      }
      break;
    case "completed":
      if (!isOwner && !isAdmin) return { error: "Only the owner can mark a visit complete." };
      patch.status = "completed";
      break;
    case "cancelled":
      patch.status = "cancelled";
      break;
    default:
      return { error: "Unknown action." };
  }
  const [updated] = await db.update("visits", { id: visitId }, patch);
  return { visit: updated };
}

export function icsFor(row: VisitRow) {
  const start = new Date(row.visit.starts_at);
  const end = new Date(start.getTime() + 45 * 60000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Every Space//Visits//EN", "BEGIN:VEVENT",
    `UID:${row.visit.id}@basera`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:Every Space visit · ${row.property.title.replace(/[,;]/g, " ")}`,
    `LOCATION:${row.property.locality}, Bengaluru`,
    `DESCRIPTION:${row.visit.mode === "video" ? "Video walkthrough" : "In-person visit"} booked on Every Space. Never pay a token amount before visiting.`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
