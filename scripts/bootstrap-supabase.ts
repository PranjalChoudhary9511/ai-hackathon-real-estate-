/**
 * Runs before every build (see "prebuild"). If Supabase is configured, the schema exists and nothing has been
 * seeded yet, it loads the catalogue + demo accounts. Never fails the build.
 */
import { bootstrapSupabase } from "../lib/db/bootstrap";

bootstrapSupabase({ log: (s) => console.log(`[bootstrap] ${s}`) })
  .then((r) => console.log(`[bootstrap] ${r.status}${r.detail ? ` — ${r.detail}` : ""}`))
  .catch((e) => console.log("[bootstrap] skipped:", e instanceof Error ? e.message : e))
  .finally(() => process.exit(0));
