/**
 * End-to-end smoke test of the domain layer (works against the local JSON store or Supabase).
 *   NODE_OPTIONS=--conditions=react-server pnpm tsx scripts/smoke.ts
 * Exercises the cross-role flows: seeker books → owner confirms → seeker sees it; authorization rules;
 * search filters; property detail; matching; property chat.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { db, one } from "../lib/db";
import { getPropertyDetail, searchProperties, toggleFavorite, getFavoriteIds } from "../lib/data/properties";
import { createVisit, updateVisit, visitsForOwner, visitsForSeeker } from "../lib/data/visits";
import { scoreMatch } from "../lib/matching/score";
import { getThread, sendMessage, startPropertyChat } from "../lib/data/messages";
import { DEMO } from "../lib/seed/generate";

let failures = 0;
const ok = (cond: unknown, label: string) => {
  console.log(`${cond ? "✓" : "✗"} ${label}`);
  if (!cond) failures++;
};

async function main() {
  const seeker = (await one("profiles", { email: DEMO.seeker.email }))!;
  const owner = (await one("profiles", { email: DEMO.seller.email }))!;
  const admin = (await one("profiles", { email: DEMO.admin.email }))!;
  ok(seeker && owner && admin, "demo accounts exist");

  // Search & filters
  const all = await searchProperties({ mode: "rent" });
  const filtered = await searchProperties({ mode: "rent", water24: "1", backup: "1", max: "40000" });
  ok(all.total > 20, `rent search returns listings (${all.total})`);
  ok(filtered.total <= all.total && filtered.items.every((c) => c.price <= 40000), `metric + budget filters narrow results (${filtered.total})`);
  const work = await searchProperties({ mode: "workspace" });
  ok(work.items.every((c) => ["office", "coworking", "retail"].includes(c.category)), `workspace mode only returns commercial (${work.total})`);

  // Detail
  const target = (await db.select("properties", { eq: { owner_id: owner.id, status: "live" } })).find((p) => p.intent === "rent") ?? (await db.select("properties", { eq: { owner_id: owner.id, status: "live" } }))[0]!;
  const detail = await getPropertyDetail(target.slug);
  ok(detail && Object.keys(detail.metrics).length >= 100, `property detail has 100+ metrics (${detail ? Object.keys(detail.metrics).length : 0})`);
  ok(detail && detail.scenes.length >= 3 && detail.plan && detail.plan.rooms.every((r) => r.scene_id), "360 scenes linked to every floor-plan room");

  // Favorites
  const before = (await getFavoriteIds(seeker.id)).includes(target.id);
  await toggleFavorite(seeker.id, target.id);
  ok((await getFavoriteIds(seeker.id)).includes(target.id) !== before, "favorite toggles");
  await toggleFavorite(seeker.id, target.id);

  // Visit lifecycle across roles
  const slots = detail!.slots;
  let startsAt = "";
  for (let i = 1; i <= 14 && !startsAt; i++) {
    const d = new Date(Date.now() + 330 * 60000 + i * 86400000);
    const s = slots.find((x) => x.weekday === d.getUTCDay());
    if (s) startsAt = `${d.toISOString().slice(0, 10)}T${s.start_time}:00+05:30`;
  }
  const existing = (await db.select("visits", { eq: { property_id: target.id, seeker_id: seeker.id } })).filter((v) => ["requested", "confirmed", "rescheduled"].includes(v.status));
  for (const v of existing) await updateVisit(seeker, v.id, { status: "cancelled" });

  const outside = await createVisit(seeker, { propertyId: target.id, startsAt: startsAt.replace(/T\d\d:\d\d/, "T03:00"), mode: "in_person", partySize: 2, notes: "" });
  ok("error" in outside, "booking outside owner's hours is rejected");
  const own = await createVisit(owner, { propertyId: target.id, startsAt, mode: "in_person", partySize: 1, notes: "" });
  ok("error" in own, "owner cannot book their own listing");
  const booked = await createVisit(seeker, { propertyId: target.id, startsAt, mode: "in_person", partySize: 2, notes: "smoke test" });
  ok("visit" in booked, `seeker books a visit (${startsAt})`);
  if (!("visit" in booked) || !booked.visit) throw new Error("error" in booked ? booked.error : "booking failed");
  const visitId = booked.visit.id;
  const dup = await createVisit(seeker, { propertyId: target.id, startsAt, mode: "in_person", partySize: 2, notes: "" });
  ok("error" in dup, "double booking the same slot is rejected");

  ok((await visitsForOwner(owner.id)).some((r) => r.visit.id === visitId), "visit appears in owner inbox");
  const stranger = (await db.select("profiles", { eq: { is_demo: true } }))[0]!;
  ok("error" in (await updateVisit(stranger, visitId, { status: "confirmed" })), "unrelated user cannot touch the visit");
  ok("error" in (await updateVisit(seeker, visitId, { status: "confirmed" })), "seeker cannot self-confirm");
  ok("visit" in (await updateVisit(owner, visitId, { status: "confirmed" })), "owner confirms");
  const mine = (await visitsForSeeker(seeker.id)).find((r) => r.visit.id === visitId);
  ok(mine?.visit.status === "confirmed", "seeker sees it confirmed");
  await updateVisit(seeker, visitId, { status: "cancelled" });

  // Matching
  const me = (await one("lifestyle_profiles", { user_id: seeker.id }))!;
  const others = await db.select("lifestyle_profiles", {});
  const scores = others.filter((o) => o.user_id !== seeker.id).map((o) => scoreMatch(me, o)).filter((s) => !s.blocked);
  ok(scores.filter((s) => s.score >= 80).length >= 15, `flatmate pool ≥80% is healthy (${scores.filter((s) => s.score >= 80).length})`);

  // Property chat
  const chat = await startPropertyChat(seeker, target.id);
  ok("conversationId" in chat, "seeker opens a chat with the owner");
  if ("conversationId" in chat) {
    ok("error" in (await startPropertyChat(owner, target.id)), "owner cannot message their own listing");
    ok("message" in (await sendMessage(seeker, chat.conversationId!, "Smoke test: is the flat available?")), "seeker sends a message");
    ok("error" in (await sendMessage(stranger, chat.conversationId!, "hi")), "non-participant cannot post in the thread");
    const thread = await getThread(owner, chat.conversationId!);
    ok(!!thread, "owner can read the thread");
    ok(!(await getThread(stranger, chat.conversationId!)), "non-participant cannot read the thread");
  }

  // clean up the test message so demo data stays tidy
  for (const m of await db.select("messages", { eq: { sender_id: seeker.id } })) if (m.body.startsWith("Smoke test")) await db.remove("messages", { id: m.id });

  console.log(failures ? `\n${failures} check(s) failed` : "\nAll smoke checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
