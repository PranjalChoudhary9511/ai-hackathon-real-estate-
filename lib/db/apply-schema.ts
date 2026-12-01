/**
 * Creates the database tables on a brand-new Supabase project, with no manual SQL-editor step.
 * Connects with the Postgres connection string that the Supabase integration puts in the environment
 * (POSTGRES_URL_NON_POOLING / POSTGRES_URL), runs supabase/setup.sql once, then asks the REST API to reload
 * its schema cache. Does nothing if the tables already exist, so it is safe to call on every build.
 * No `server-only` import so plain Node (tsx, at build time) can run it too.
 */
import fs from "node:fs";
import path from "node:path";

export type SchemaResult = { status: "applied" | "exists" | "no-connection" | "error"; detail?: string };

/** Drop query params (sslmode, supa=…) — we set TLS ourselves, and newer pg versions treat sslmode=require strictly. */
function clean(url: string) {
  const q = url.indexOf("?");
  return q === -1 ? url : url.slice(0, q);
}

/** Extra profile columns (company/brand, website, city, about). Idempotent, so it is safe on every build and at runtime. */
export const PROFILE_FIELDS_SQL = `
alter table public.profiles add column if not exists company text;
alter table public.profiles add column if not exists website text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists about text;
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
notify pgrst, 'reload schema';
`;

function connectionStrings() {
  return [process.env.POSTGRES_URL_NON_POOLING, process.env.POSTGRES_URL, process.env.POSTGRES_PRISMA_URL]
    .filter((u): u is string => !!u && /^postgres(ql)?:\/\//.test(u))
    .map(clean);
}

/**
 * Brings an already-created database up to date with the profile fields the app writes (and makes sure the
 * `avatars` storage bucket exists). Does nothing when the base tables aren't there yet (the full setup.sql
 * creates the columns) or when no Postgres connection string is available.
 */
export async function ensureProfileFields(log: (s: string) => void = () => {}): Promise<SchemaResult> {
  const candidates = connectionStrings();
  if (!candidates.length) return { status: "no-connection", detail: "No POSTGRES_URL* variable is set." };
  const pgMod = (await import("pg")) as unknown as { Client?: typeof import("pg").Client; default?: { Client: typeof import("pg").Client } };
  const Client = (pgMod.Client ?? pgMod.default?.Client)!;
  let lastError = "";
  for (const connectionString of candidates) {
    const client = new Client({ connectionString, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15_000 });
    try {
      await client.connect();
      const has = await client.query("select to_regclass('public.profiles') as t");
      if (!has.rows[0]?.t) return { status: "no-connection", detail: "profiles table not created yet" };
      await client.query(PROFILE_FIELDS_SQL);
      return { status: "applied" };
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      log(`profile-fields attempt failed: ${lastError.replace(/postgres(ql)?:\/\/\S+/g, "postgres://…")}`);
    } finally {
      await client.end().catch(() => undefined);
    }
  }
  return { status: "error", detail: lastError };
}

export async function applySchemaIfMissing(log: (s: string) => void = () => {}): Promise<SchemaResult> {
  const candidates = [process.env.POSTGRES_URL_NON_POOLING, process.env.POSTGRES_URL, process.env.POSTGRES_PRISMA_URL]
    .filter((u): u is string => !!u && /^postgres(ql)?:\/\//.test(u))
    .map(clean);
  if (!candidates.length) return { status: "no-connection", detail: "No POSTGRES_URL* variable is set." };

  const sqlFile = path.join(process.cwd(), "supabase", "setup.sql");
  if (!fs.existsSync(sqlFile)) return { status: "error", detail: "supabase/setup.sql not found in the deployment." };

  // pg is CommonJS: depending on the loader, `Client` is a named export or lives on `default`.
  const pgMod = (await import("pg")) as unknown as { Client?: typeof import("pg").Client; default?: { Client: typeof import("pg").Client } };
  const Client = (pgMod.Client ?? pgMod.default?.Client)!;
  let lastError = "";
  for (const connectionString of candidates) {
    const client = new Client({ connectionString, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 15_000 });
    try {
      await client.connect();
      const has = await client.query("select to_regclass('public.profiles') as t, to_regclass('public.properties') as p");
      if (has.rows[0]?.t && has.rows[0]?.p) return { status: "exists" };
      log("tables missing — applying supabase/setup.sql");
      await client.query(fs.readFileSync(sqlFile, "utf8"));
      await client.query("notify pgrst, 'reload schema'");
      return { status: "applied" };
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      log(`connection attempt failed: ${lastError.replace(/postgres(ql)?:\/\/\S+/g, "postgres://…")}`);
    } finally {
      await client.end().catch(() => undefined);
    }
  }
  return { status: "error", detail: lastError };
}
