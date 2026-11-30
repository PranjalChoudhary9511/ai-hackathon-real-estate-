import { bootstrapSupabase } from "@/lib/db/bootstrap";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * One-time database setup. Seeds an EMPTY Supabase project (demo accounts, listings, flatmates); once any listing
 * exists it refuses to run, so it can't overwrite real data. Visit /api/setup after running supabase/setup.sql.
 */
export async function GET() {
  const r = await bootstrapSupabase();
  const hint =
    r.status === "no-schema" ? "Run supabase/setup.sql in the Supabase SQL editor first, then reload this URL." :
    r.status === "not-configured" ? "Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY." :
    r.status === "already" ? "Already set up — nothing to do." :
    r.status === "seeded" ? "Done. Demo logins use the password shown on the login page." : undefined;
  return Response.json({ ...r, hint }, { status: r.status === "error" ? 500 : 200 });
}
