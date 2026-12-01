import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, isSupabaseConfigured, nowIso, one, supabaseReady } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/db/json-driver";
import { adminClient } from "@/lib/db/supabase-driver";
import { supabaseServer } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

const COOKIE = "basera_session";
const secret = () => process.env.AUTH_SECRET || "basera-local-dev-secret-change-me";

function sign(uid: string) {
  return `${uid}.${createHmac("sha256", secret()).update(uid).digest("hex")}`;
}
function unsign(token: string | undefined) {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  const uid = token.slice(0, i);
  const expected = Buffer.from(sign(uid));
  const got = Buffer.from(token);
  return expected.length === got.length && timingSafeEqual(expected, got) ? uid : null;
}

/** Current signed-in user's profile (null if signed out). Cached per request. */
export const getUser = cache(async (): Promise<Profile | null> => {
  // Accounts live in Supabase Auth whenever keys are configured — it needs no tables, so sign-up/log-in
  // stay consistent across serverless instances even before the schema has been applied.
  const viaSupabase = isSupabaseConfigured();
  let uid: string | null = null;
  if (viaSupabase) {
    try {
      const sb = await supabaseServer();
      const { data } = await sb.auth.getUser();
      uid = data.user?.id ?? null;
    } catch {
      uid = null;
    }
  }
  // Local (JSON) sessions: dev mode, and demo accounts that only exist in the built-in store.
  if (!uid && !(await supabaseReady())) uid = unsign((await cookies()).get(COOKIE)?.value);
  if (!uid) return null;
  const existing = await one("profiles", { id: uid }).catch(() => null);
  if (existing || !viaSupabase) return existing;
  // Signed in through Supabase Auth but the profile row is missing (schema not applied yet, another
  // serverless instance, or an interrupted sign-up): rebuild it from the auth record.
  try {
    const { data } = await adminClient().auth.admin.getUserById(uid);
    const au = data.user;
    if (!au) return null;
    const meta = (au.user_metadata ?? {}) as { full_name?: string; phone?: string; role?: string };
    const roles: Role[] = meta.role === "seller" ? ["seeker", "seller"] : ["seeker"];
    const row = { ...baseProfile(uid, meta.full_name || (au.email ?? "Member").split("@")[0]!, au.email ?? ""), phone: meta.phone ?? null, roles };
    await db.upsert("profiles", row, ["id"]).catch(() => undefined);
    return row;
  } catch {
    return null;
  }
});

export async function requireUser(next = "/dashboard") {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireRole(role: Role, next: string) {
  const u = await requireUser(next);
  if (!u.roles.includes(role)) redirect(role === "seller" ? "/sell" : "/");
  return u;
}

export function hasRole(u: Profile | null, r: Role) {
  return !!u?.roles.includes(r);
}

async function setLocalSession(uid: string) {
  (await cookies()).set(COOKIE, sign(uid), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production" });
}

export const SIGNIN_FAILED = "We couldn't sign you in with those details. Check them and try again — or create an account if you're new.";

export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  email = email.trim().toLowerCase();
  if (!email || !password) return { error: SIGNIN_FAILED };
  if (isSupabaseConfigured()) {
    try {
      const sb = await supabaseServer();
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (!error) return {};
    } catch {
      /* fall through to the built-in store */
    }
    if (await supabaseReady()) return { error: SIGNIN_FAILED };
  }
  const cred = await one("credentials", { email });
  if (!cred || !verifyPassword(password, cred.password_hash)) return { error: SIGNIN_FAILED };
  await setLocalSession(cred.user_id);
  return {};
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  phone?: string;
}

/**
 * Creates the account, stores the details (name, email, phone, role) and signs the person in.
 * Signing up with an email that already exists with the SAME password just signs them in, so a
 * double-submit or a forgotten account never dead-ends; a different password points to login.
 */
export async function signUp(input: SignUpInput): Promise<{ error?: string; id?: string; existing?: boolean; switchTo?: "login" }> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const phone = (input.phone ?? "").replace(/[^\d+]/g, "").slice(0, 15) || null;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };
  if (input.password.length < 8) return { error: "Use at least 8 characters for your password." };
  const roles: Role[] = input.role === "seller" ? ["seeker", "seller"] : ["seeker"];
  const exists = { error: "That email already has an account. Log in instead.", switchTo: "login" as const };
  let id: string;

  if (isSupabaseConfigured()) {
    const admin = adminClient();
    const { data, error } = await admin.auth.admin.createUser({ email, password: input.password, email_confirm: true, user_metadata: { full_name: name, phone, role: input.role } });
    if (error || !data.user) {
      if (error && /already|registered|exists/i.test(error.message)) {
        const sb = await supabaseServer();
        const { data: s, error: e } = await sb.auth.signInWithPassword({ email, password: input.password });
        if (e || !s.user) return exists;
        if (input.role === "seller") await addRole(s.user.id, "seller");
        return { id: s.user.id, existing: true };
      }
      return { error: "We couldn't create your account just now. Please try again in a moment." };
    }
    id = data.user.id;
    await db.upsert("profiles", { ...baseProfile(id, name, email), phone, roles }, ["id"]).catch(() => undefined);
    const sb = await supabaseServer();
    const { error: e2 } = await sb.auth.signInWithPassword({ email, password: input.password });
    if (e2) return { error: "Your account is ready, but we couldn't sign you in automatically. Please log in." , switchTo: "login" };
  } else {
    const cred = await one("credentials", { email });
    if (cred) {
      if (!verifyPassword(input.password, cred.password_hash)) return exists;
      await setLocalSession(cred.user_id);
      if (input.role === "seller") await addRole(cred.user_id, "seller");
      return { id: cred.user_id, existing: true };
    }
    id = crypto.randomUUID();
    await db.insert("profiles", { ...baseProfile(id, name, email), phone, roles });
    await db.insert("credentials", { user_id: id, email, password_hash: hashPassword(input.password) });
    await setLocalSession(id);
  }
  return { id };
}

function baseProfile(id: string, name: string, email: string): Profile {
  return { id, email, full_name: name, avatar_url: null, phone: null, roles: ["seeker"], kyc_status: "none", response_rate: 100, is_demo: false, created_at: nowIso() };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    try {
      const sb = await supabaseServer();
      await sb.auth.signOut();
    } catch {
      /* ignore */
    }
  }
  (await cookies()).delete(COOKIE);
}

export async function addRole(uid: string, role: Role) {
  const p = await one("profiles", { id: uid });
  if (!p || p.roles.includes(role)) return;
  await db.update("profiles", { id: uid }, { roles: [...p.roles, role] });
}
