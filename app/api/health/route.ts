import { db, isSupabaseConfigured, supabaseReady } from "@/lib/db";
import { getFeatured } from "@/lib/data/properties";

/** Deploy health check: which data driver is active and whether a basic read works. Never returns secret values. */
export async function GET() {
  const env = {
    supabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnon: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    supabaseService: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    authSecret: !!process.env.AUTH_SECRET,
  };
  const driver = (await supabaseReady()) ? "supabase" : isSupabaseConfigured() ? "json (Supabase not set up yet — fallback)" : "json";
  const t0 = Date.now();
  try {
    const props = await db.select("properties", { eq: { status: "live" }, limit: 1 });
    const featured = await getFeatured("rent", 2);
    return Response.json({ ok: true, driver, env, liveSample: props.length, featured: featured.length, ms: Date.now() - t0 });
  } catch (e) {
    const err = e instanceof Error ? e : new Error(String(e));
    return Response.json({ ok: false, driver, env, error: err.message, where: err.stack?.split("\n").slice(1, 6).map((s) => s.trim()), ms: Date.now() - t0 }, { status: 500 });
  }
}
