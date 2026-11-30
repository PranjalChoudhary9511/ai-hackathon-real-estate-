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

export const db: Driver = new Proxy({} as Driver, {
  get(_t, prop) {
    const d = isSupabaseConfigured() ? supabaseDriver() : jsonDriver();
    return (d as unknown as Record<string | symbol, unknown>)[prop];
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
