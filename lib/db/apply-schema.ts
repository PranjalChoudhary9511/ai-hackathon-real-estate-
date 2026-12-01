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
