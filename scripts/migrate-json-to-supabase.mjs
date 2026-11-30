// Copies the local JSON data store (.data/db.json) into the Supabase tables.
//
// Run AFTER the schema migrations (supabase/migrations/0001_init.sql, 0002_funnels.sql)
// have been applied to the Supabase project.
//
//   node --env-file=.env.local scripts/migrate-json-to-supabase.mjs
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
// It refuses to write into a table that already has rows, so re-running is safe.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Add them to .env.local first.");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const data = JSON.parse(readFileSync(new URL("../.data/db.json", import.meta.url), "utf8"));

// Parents before children, so foreign keys resolve.
const ORDER = [
  "profiles", "lifestyle_profiles", "family_members", "localities", "pois",
  "properties", "property_metrics", "property_media", "tour_scenes", "floor_plans", "project_updates",
  "visit_slots", "visits", "favorites", "saved_searches", "reviews", "swipes", "matches",
  "conversations", "messages", "contact_shares", "kyc_verifications", "credentials", "leads",
];
const BATCH = 500;

let failed = false;
for (const table of ORDER) {
  const rows = data[table];
  if (!Array.isArray(rows) || rows.length === 0) {
    console.log(`${table.padEnd(22)} skipped (no rows)`);
    continue;
  }

  const { count, error: countErr } = await sb.from(table).select("*", { count: "exact", head: true });
  if (countErr) {
    console.error(`${table}: cannot read table. Has the schema migration been applied? ${countErr.message}`);
    failed = true;
    break;
  }
  if (count > 0) {
    console.log(`${table.padEnd(22)} skipped (already has ${count} rows)`);
    continue;
  }

  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const { error } = await sb.from(table).insert(chunk);
    if (error) {
      console.error(`${table}: rows ${i}-${i + chunk.length} failed: ${error.message}`);
      failed = true;
      break;
    }
    inserted += chunk.length;
  }
  console.log(`${table.padEnd(22)} inserted ${inserted} / ${rows.length}`);
  if (failed) break;
}

if (failed) {
  console.error("\nStopped on an error. Fix it, then re-run; tables already filled are skipped.");
  process.exit(1);
}
console.log("\nDone. Every table is copied. Check /api/health on the site: driver should say supabase.");
