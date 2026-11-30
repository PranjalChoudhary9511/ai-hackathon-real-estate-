/**
 * Seeds Supabase with Bangalore localities, ~130 listings, 360 tours, metrics, flatmates and demo accounts.
 *   pnpm seed            → seed (idempotent-ish: clears Every Space tables first)
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local and the SQL in supabase/migrations applied.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { DEMO, generateSeed } from "../lib/seed/generate";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });

async function ensureUser(email: string, name: string) {
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email === email);
  if (existing) return existing.id;
  const { data, error } = await sb.auth.admin.createUser({ email, password: DEMO.password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  return data.user!.id;
}

const ORDER = [
  "localities", "profiles", "pois", "properties", "property_metrics", "property_media", "tour_scenes", "floor_plans",
  "project_updates", "reviews", "visit_slots", "lifestyle_profiles", "kyc_verifications", "visits", "favorites",
  "swipes", "matches", "conversations", "messages",
] as const;

async function main() {
  console.log("→ ensuring demo auth users");
  const seeker = await ensureUser(DEMO.seeker.email, DEMO.seeker.name);
  const seller = await ensureUser(DEMO.seller.email, DEMO.seller.name);
  const admin = await ensureUser(DEMO.admin.email, DEMO.admin.name);
  const data = generateSeed({ seeker, seller, admin });

  console.log("→ clearing existing rows");
  for (const t of [...ORDER].reverse()) {
    if (t === "profiles") {
      await sb.from(t).delete().eq("is_demo", true);
      continue;
    }
    const col = t === "localities" ? "id" : t === "property_metrics" || t === "floor_plans" ? "property_id" : t === "favorites" || t === "lifestyle_profiles" ? "user_id" : t === "swipes" ? "swiper_id" : "id";
    const { error } = await sb.from(t).delete().not(col, "is", null);
    if (error) console.warn(`  ${t}: ${error.message}`);
  }

  for (const t of ORDER) {
    const rows = data[t] as unknown[];
    process.stdout.write(`→ ${t} (${rows.length}) `);
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      const { error } = await sb.from(t).upsert(chunk as never[], { ignoreDuplicates: false });
      if (error) {
        console.error(`\n  ✖ ${t}: ${error.message}`);
        process.exit(1);
      }
      process.stdout.write(".");
    }
    console.log(" ✓");
  }
  console.log(`\nDone. Demo logins (password "${DEMO.password}"): ${DEMO.seeker.email}, ${DEMO.seller.email}, ${DEMO.admin.email}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
