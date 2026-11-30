import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TableName, Tables } from "@/lib/types";
import type { Driver, Filter } from "./index";

const g = globalThis as unknown as { __baseraSb?: SupabaseClient; __baseraSbDriver?: Driver };

/** Server-side admin client (service role). Authorization is enforced in lib/data/* before every write. */
export function adminClient() {
  if (!g.__baseraSb) {
    g.__baseraSb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return g.__baseraSb;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function apply(q: any, f?: Filter) {
  if (f?.eq) for (const [k, v] of Object.entries(f.eq)) q = v === null ? q.is(k, null) : q.eq(k, v);
  if (f?.in) for (const [k, vs] of Object.entries(f.in)) q = q.in(k, vs);
  if (f?.contains) for (const [k, v] of Object.entries(f.contains)) q = q.contains(k, [v]);
  if (f?.order) q = q.order(f.order.col, { ascending: f.order.asc ?? true });
  if (f?.limit) q = q.limit(f.limit);
  return q;
}

async function selectAll<K extends TableName>(table: K, f?: Filter): Promise<Tables[K][]> {
  const sb = adminClient();
  // PostgREST caps rows per request; page through when no explicit limit.
  if (f?.limit) {
    const { data, error } = await apply(sb.from(table).select("*"), f);
    if (error) throw new Error(`${table}: ${error.message}`);
    return data as Tables[K][];
  }
  const out: Tables[K][] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const { data, error } = await apply(sb.from(table).select("*"), f).range(from, from + page - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    out.push(...(data as Tables[K][]));
    if (!data || data.length < page) break;
  }
  return out;
}

export function supabaseDriver(): Driver {
  if (g.__baseraSbDriver) return g.__baseraSbDriver;
  const d: Driver = {
    name: "supabase",
    select: selectAll,
    async insert(table, rows) {
      const { data, error } = await adminClient().from(table).insert(rows as never).select("*");
      if (error) throw new Error(`${table}: ${error.message}`);
      return data as never;
    },
    async update(table, eq, patch) {
      const { data, error } = await apply(adminClient().from(table).update(patch as never), { eq }).select("*");
      if (error) throw new Error(`${table}: ${error.message}`);
      return data as never;
    },
    async remove(table, eq) {
      const { data, error } = await apply(adminClient().from(table).delete(), { eq }).select("*");
      if (error) throw new Error(`${table}: ${error.message}`);
      return (data as unknown[]).length;
    },
    async upsert(table, rows, conflict) {
      const { data, error } = await adminClient().from(table).upsert(rows as never, { onConflict: conflict.join(",") }).select("*");
      if (error) throw new Error(`${table}: ${error.message}`);
      return data as never;
    },
  };
  g.__baseraSbDriver = d;
  return d;
}
