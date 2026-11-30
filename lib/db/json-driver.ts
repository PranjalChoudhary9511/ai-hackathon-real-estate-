import "server-only";
import fs from "node:fs";
import path from "node:path";
import { scryptSync, randomBytes } from "node:crypto";
import type { TableName, Tables } from "@/lib/types";
import { DEMO, generateSeed, type SeedData } from "@/lib/seed/generate";
import type { Driver, Filter } from "./index";

/**
 * Zero-config local database: an in-memory store persisted to .data/db.json.
 * Used automatically when Supabase env vars are absent (dev + offline demos).
 */
const FILE = path.join(process.cwd(), ".data", "db.json");

type Store = SeedData;
const g = globalThis as unknown as { __baseraStore?: Store; __baseraMtime?: number };

export function hashPassword(pw: string) {
  const salt = randomBytes(8).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return scryptSync(pw, salt, 32).toString("hex") === hash;
}

function fileMtime() {
  try {
    return fs.statSync(FILE).mtimeMs;
  } catch {
    return 0;
  }
}

/**
 * Returns the in-memory store, reloading from disk whenever another process
 * (a script, a second server instance) has written a newer copy — so no writer
 * ever saves a stale snapshot over someone else's changes.
 */
function load(): Store {
  const m = fileMtime();
  if (g.__baseraStore && (m === 0 || m <= (g.__baseraMtime ?? 0))) return g.__baseraStore;
  try {
    if (m) {
      g.__baseraStore = JSON.parse(fs.readFileSync(FILE, "utf8")) as Store;
      g.__baseraMtime = m;
      return g.__baseraStore;
    }
  } catch {
    if (g.__baseraStore) return g.__baseraStore; // mid-write by another process; keep current copy
  }
  const seed = generateSeed();
  const byEmail = (e: string) => seed.profiles.find((p) => p.email === e)!;
  seed.credentials = [DEMO.seeker.email, DEMO.seller.email, DEMO.admin.email].map((email) => ({
    user_id: byEmail(email).id,
    email,
    password_hash: hashPassword(DEMO.password),
  }));
  g.__baseraStore = seed;
  persist();
  return seed;
}

/** Write-through (atomic rename) so the file always reflects the latest committed state. */
function persist() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(g.__baseraStore));
    fs.renameSync(tmp, FILE);
    g.__baseraMtime = fileMtime();
  } catch {
    /* read-only FS (e.g. serverless) — keep in memory */
  }
}

function matches(row: Record<string, unknown>, f?: Filter) {
  if (!f) return true;
  if (f.eq) for (const [k, v] of Object.entries(f.eq)) if (row[k] !== v) return false;
  if (f.in) for (const [k, vs] of Object.entries(f.in)) if (!vs.includes(row[k])) return false;
  if (f.contains)
    for (const [k, v] of Object.entries(f.contains)) {
      const arr = row[k];
      if (!Array.isArray(arr) || !arr.includes(v)) return false;
    }
  return true;
}

const clone = <T,>(x: T): T => structuredClone(x);

/** Tables added after a local store was seeded (e.g. `leads`) start out empty. */
function tableOf(s: Store, table: TableName) {
  const st = s as unknown as Record<string, unknown[]>;
  return (st[table] ??= []);
}

/** Built per call (cheap — the data itself is cached in g.__baseraStore) so edits here hot-reload in dev. */
export function jsonDriver(): Driver {
  const driver: Driver = {
    name: "json",
    async select<K extends TableName>(table: K, f?: Filter) {
      const s = load();
      let rows = (tableOf(s, table) as Record<string, unknown>[]).filter((r) => matches(r, f));
      if (f?.order) {
        const { col, asc = true } = f.order;
        rows = [...rows].sort((a, b) => {
          const x = a[col] as string | number;
          const y = b[col] as string | number;
          return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1);
        });
      }
      if (f?.limit) rows = rows.slice(0, f.limit);
      return clone(rows) as unknown as Tables[K][];
    },
    async insert<K extends TableName>(table: K, rows: Tables[K] | Tables[K][]) {
      const s = load();
      const list = Array.isArray(rows) ? rows : [rows];
      (tableOf(s, table) as Tables[K][]).push(...clone(list));
      persist();
      return clone(list);
    },
    async update<K extends TableName>(table: K, eq: Record<string, unknown>, patch: Partial<Tables[K]>) {
      const s = load();
      const out: Tables[K][] = [];
      for (const row of tableOf(s, table) as Record<string, unknown>[]) {
        if (matches(row, { eq })) {
          Object.assign(row, clone(patch));
          out.push(clone(row) as unknown as Tables[K]);
        }
      }
      persist();
      return out;
    },
    async remove<K extends TableName>(table: K, eq: Record<string, unknown>) {
      const s = load();
      const before = tableOf(s, table).length;
      (s as unknown as Record<string, unknown[]>)[table] = (tableOf(s, table) as Record<string, unknown>[]).filter((r) => !matches(r, { eq }));
      persist();
      return before - tableOf(s, table).length;
    },
    async upsert<K extends TableName>(table: K, rows: Tables[K] | Tables[K][], conflict: string[]) {
      const s = load();
      const list = Array.isArray(rows) ? rows : [rows];
      const arr = tableOf(s, table) as Record<string, unknown>[];
      for (const r of list as unknown as Record<string, unknown>[]) {
        const existing = arr.find((x) => conflict.every((c) => x[c] === r[c]));
        if (existing) Object.assign(existing, clone(r));
        else arr.push(clone(r));
      }
      persist();
      return clone(list);
    },
  };
  return driver;
}

/** Wipe and reseed (used by /api/dev/reset in local mode). */
export function resetLocalStore() {
  g.__baseraStore = undefined;
  try {
    fs.rmSync(FILE, { force: true });
  } catch {}
  load();
}
