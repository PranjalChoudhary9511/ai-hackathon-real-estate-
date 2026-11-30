import "server-only";
import type { TableName, Tables } from "@/lib/types";
import { jsonDriver } from "./json-driver";
import { supabaseDriver } from "./supabase-driver";

export interface Filter {
  eq?: Record<string, unknown>;
  in?: Record<string, unknown[]>;
  /** array column contains value */
  contains?: Record<string, unknown>;
  order?: { col: string; asc?: boolean };
  limit?: number;
}

export interface Driver {
  name: "json" | "supabase";
  select<K extends TableName>(table: K, filter?: Filter): Promise<Tables[K][]>;
  insert<K extends TableName>(table: K, rows: Tables[K] | Tables[K][]): Promise<Tables[K][]>;
  update<K extends TableName>(table: K, eq: Record<string, unknown>, patch: Partial<Tables[K]>): Promise<Tables[K][]>;
  remove<K extends TableName>(table: K, eq: Record<string, unknown>): Promise<number>;
  upsert<K extends TableName>(table: K, rows: Tables[K] | Tables[K][], conflict: string[]): Promise<Tables[K][]>;
}

export const isSupabaseConfigured = () =>
  !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);

const g = globalThis as unknown as { __baseraSbReady?: Promise<boolean> };

/**
 * True when Supabase is configured AND its schema exists. A project whose keys are set but
 * whose migration was never run would otherwise 500 on every page, so in that case we log
 * loudly and fall back to the built-in JSON store. Transient errors are not cached.
 */
export function supabaseReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return Promise.resolve(false);
  g.__baseraSbReady ??= supabaseDriver()
    .select("properties", { limit: 1 })
    .then(
      () => true,
      (e: unknown) => {
        const msg = e instanceof Error ? e.message : String(e);
        if (/could not find the table|does not exist|schema cache/i.test(msg)) {
          console.error(`[db] Supabase keys are set but the schema is missing (${msg}). Run supabase/migrations/*.sql and \`pnpm seed\`. Using the built-in JSON store for now.`);
          return false;
        }
        g.__baseraSbReady = undefined; // transient — retry on the next call
        return true;
      },
    );
  return g.__baseraSbReady;
}

export const db: Driver = new Proxy({} as Driver, {
  get(_t, prop) {
    if (prop === "name") return isSupabaseConfigured() ? "supabase" : "json";
    return async (...args: unknown[]) => {
      const d = (await supabaseReady()) ? supabaseDriver() : jsonDriver();
      return ((d as unknown as Record<string | symbol, (...a: unknown[]) => unknown>)[prop]!)(...args);
    };
  },
});

export async function one<K extends TableName>(table: K, eq: Record<string, unknown>) {
  const rows = await db.select(table, { eq, limit: 1 });
  return rows[0] ?? null;
}

export function newId() {
  return crypto.randomUUID();
}

export function nowIso() {
  return new Date().toISOString();
}
