/**
 * One-time Supabase bootstrap: demo auth users + the seed catalogue (localities, listings, 360 tours,
 * flatmates, demo conversations). Safe to call repeatedly — it does nothing once listings exist.
 * Used by `scripts/bootstrap-supabase.ts` (runs before every build), `scripts/seed.ts` and /api/setup.
 * Deliberately has no `server-only` import so plain Node (tsx) can run it too.
 */
import { createClient } from "@supabase/supabase-js";
import { DEMO, generateSeed } from "../seed/generate";
import { applySchemaIfMissing, ensureProfileFields } from "./apply-schema";

export type BootstrapResult = { status: "seeded" | "already" | "no-schema" | "not-configured" | "error"; detail?: string };

const ORDER = [
  "localities", "profiles", "pois", "properties", "property_metrics", "property_media", "tour_scenes", "floor_plans",
  "project_updates", "reviews", "visit_slots", "lifestyle_profiles", "kyc_verifications", "visits", "favorites",
  "swipes", "matches", "conversations", "messages",
] as const;

async function pool<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]!);
    }),
  );
}

export async function bootstrapSupabase(opts: { force?: boolean; log?: (s: string) => void } = {}): Promise<BootstrapResult> {
  const log = opts.log ?? (() => {});
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { status: "not-configured" };
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // Existing databases: add the newer profile columns (company, website, city, about) and the avatars bucket.
  const fields = await ensureProfileFields(log);
  log(`profile fields: ${fields.status}${fields.detail ? ` — ${fields.detail}` : ""}`);

  const missing = (m: string) => /could not find the table|does not exist|schema cache/i.test(m);
  // A plain select (not HEAD) so a missing table comes back with a readable message.
  let probe = await sb.from("properties").select("id").limit(1);
  if (probe.error && (missing(probe.error.message) || probe.status === 404)) {
    // Fresh project: create the tables ourselves, then wait for the REST API to pick them up.
    const applied = await applySchemaIfMissing(log);
    log(`schema: ${applied.status}${applied.detail ? ` — ${applied.detail}` : ""}`);
    for (let i = 0; i < 8 && applied.status !== "error" && applied.status !== "no-connection"; i++) {
      probe = await sb.from("properties").select("id").limit(1);
      if (!probe.error) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  if (probe.error) {
    return missing(probe.error.message) || probe.status === 404
      ? { status: "no-schema", detail: "The database tables don't exist yet — run supabase/setup.sql in the Supabase SQL editor." }
      : { status: "error", detail: probe.error.message };
  }
  if ((probe.data?.length ?? 0) > 0 && !opts.force) return { status: "already" };

  try {
    const ensureUser = async (email: string, name: string) => {
      const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 });
      const existing = list?.users.find((u) => u.email === email);
      if (existing) return existing.id;
      const { data, error } = await sb.auth.admin.createUser({ email, password: DEMO.password, email_confirm: true, user_metadata: { full_name: name } });
      if (error) throw error;
      return data.user!.id;
    };
    log("ensuring demo auth users");
    const [seeker, seller, admin] = await Promise.all([ensureUser(DEMO.seeker.email, DEMO.seeker.name), ensureUser(DEMO.seller.email, DEMO.seller.name), ensureUser(DEMO.admin.email, DEMO.admin.name)]);
    const data = generateSeed({ seeker, seller, admin });

    log("clearing previous seed rows");
    for (const t of [...ORDER].reverse()) {
      if (t === "profiles") {
        await sb.from(t).delete().eq("is_demo", true);
        continue;
      }
      const col = t === "localities" ? "id" : t === "property_metrics" || t === "floor_plans" ? "property_id" : t === "favorites" || t === "lifestyle_profiles" ? "user_id" : t === "swipes" ? "swiper_id" : "id";
      await sb.from(t).delete().not(col, "is", null);
    }

    for (const t of ORDER) {
      const rows = data[t] as unknown[];
      const chunks: unknown[][] = [];
      for (let i = 0; i < rows.length; i += 500) chunks.push(rows.slice(i, i + 500));
      log(`${t} (${rows.length})`);
      // Parents must exist before children, so tables load one after another; chunks within a table load in parallel.
      await pool(chunks, 4, async (chunk) => {
        const { error } = await sb.from(t).upsert(chunk as never[], { ignoreDuplicates: false });
        if (error) throw new Error(`${t}: ${error.message}`);
      });
    }
    return { status: "seeded" };
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    return missing(m) ? { status: "no-schema", detail: "The database tables don't exist yet — run supabase/setup.sql in the Supabase SQL editor." } : { status: "error", detail: m };
  }
}
