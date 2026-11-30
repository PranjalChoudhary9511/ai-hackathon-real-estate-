/**
 * Seeds Supabase with Bangalore localities, ~130 listings, 360 tours, metrics, flatmates and demo accounts.
 *   pnpm seed            → wipes the seed tables and reloads them
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local and the SQL in supabase/setup.sql applied.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import { bootstrapSupabase } from "../lib/db/bootstrap";
import { DEMO } from "../lib/seed/generate";

bootstrapSupabase({ force: true, log: (s) => console.log(`→ ${s}`) }).then((r) => {
  if (r.status !== "seeded") {
    console.error(`✖ ${r.status}${r.detail ? `: ${r.detail}` : ""}`);
    process.exit(1);
  }
  console.log(`\nDone. Demo logins (password "${DEMO.password}"): ${DEMO.seeker.email}, ${DEMO.seller.email}, ${DEMO.admin.email}`);
});
