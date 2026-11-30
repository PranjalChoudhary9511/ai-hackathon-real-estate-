/**
 * Seller journey, end to end against whatever DB is configured (local JSON or Supabase):
 * new owner signs up → creates a listing through every wizard step → submits → admin approves → it is live in search.
 *   NODE_OPTIONS=--conditions=react-server pnpm tsx scripts/check-seller.ts
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { db, one } from "../lib/db";
import { hashPassword, verifyPassword } from "../lib/db/json-driver";
import { addMedia, applySampleTour, createDraft, getEditable, replaceSlots, saveMetrics, setListingStatus, submitForReview, updateProperty, wizardData } from "../lib/data/seller";
import { reviewListing } from "../lib/data/admin";
import { searchProperties } from "../lib/data/properties";
import { DEMO } from "../lib/seed/generate";
import { newId, nowIso } from "../lib/db";

let failures = 0;
const ok = (c: unknown, l: string) => {
  console.log(`${c ? "✓" : "✗"} ${l}`);
  if (!c) failures++;
};

async function main() {
  const admin = (await one("profiles", { email: DEMO.admin.email }))!;
  const id = newId();
  const email = `check-${id.slice(0, 6)}@example.com`;
  await db.insert("profiles", { id, email, full_name: "Check Owner", avatar_url: null, phone: "+919812345678", roles: ["seeker", "seller"], kyc_status: "verified", response_rate: 100, is_demo: false, created_at: nowIso() });
  await db.insert("credentials", { user_id: id, email, password_hash: hashPassword("secret-pass-1") });
  const owner = (await one("profiles", { id }))!;
  const cred = (await one("credentials", { email }))!;
  ok(verifyPassword("secret-pass-1", cred.password_hash) && !verifyPassword("nope", cred.password_hash), "credentials stored and verify");
  ok(owner.phone === "+919812345678", "phone stored with the profile");

  const draft = await createDraft(owner);
  ok(!!draft.id, "draft created");
  const u = await updateProperty(owner, draft.id, {
    intent: "rent", category: "apartment", locality_id: "loc-koramangala", address: "12, 5th Cross, Koramangala 4th Block", price: 42000, deposit_months: 3,
    maintenance: 2500, area_sqft: 1250, bhk: 3, bathrooms: 3, floor: 4, total_floors: 8, furnishing: "semi", description: "Bright corner 3BHK with a quiet balcony.",
    highlights: ["Corner unit", "Covered parking"], wizard_step: 3,
  });
  ok(!("error" in u && u.error), "details saved");
  ok(!(await saveMetrics(owner, draft.id, { water_supply_hours: 24, power_backup: "full", lifts: 2 })).error, "metrics saved");
  ok(!(await addMedia(owner, draft.id, [{ url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600", kind: "photo", room: "Living room" }])).error, "photo added");
  const tour = await applySampleTour(owner, draft.id);
  ok(!tour || !("error" in tour && tour.error), "sample 360 tour applied");
  ok(!(await replaceSlots(owner, draft.id, [{ weekday: 6, start_time: "10:00", end_time: "13:00" }, { weekday: 0, start_time: "10:00", end_time: "13:00" }])).error, "visit slots saved");

  const stranger = (await db.select("profiles", { eq: { is_demo: true } }))[0]!;
  ok(!(await getEditable(stranger, draft.id)), "another user cannot edit the listing");

  const sub = await submitForReview(owner, draft.id);
  ok(!sub.error, "submitted for review");
  const w = await wizardData(draft.id);
  ok(w.metrics.length >= 3 && w.media.length >= 1 && w.slots.length === 2, `wizard data complete (metrics ${w.metrics.length}, media ${w.media.length}, scenes ${w.scenes.length}, slots ${w.slots.length})`);
  ok((await one("properties", { id: draft.id }))?.status === "pending_review", "status is pending_review");
  const before = await searchProperties({ mode: "rent", loc: "koramangala" });
  ok(!before.items.some((c) => c.id === draft.id), "not visible in search before approval");

  const rev = await reviewListing(admin, draft.id, "approve");
  ok(!("error" in rev && rev.error), "admin approves");
  const after = await searchProperties({ mode: "rent", loc: "koramangala" });
  ok(after.items.some((c) => c.id === draft.id), "live in search after approval");
  ok(!(await setListingStatus(owner, draft.id, "reconfirm") as { error?: string }).error, "owner can reconfirm");
  ok(!(await setListingStatus(owner, draft.id, "rented") as { error?: string }).error, "owner can mark it rented");
  await setListingStatus(owner, draft.id, "delete");
  await db.remove("credentials", { user_id: id });
  await db.remove("profiles", { id });
  console.log(failures ? `\n${failures} check(s) failed` : "\nSeller journey OK");
  process.exit(failures ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
