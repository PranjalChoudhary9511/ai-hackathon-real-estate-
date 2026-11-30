import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, isSupabaseConfigured, nowIso, one } from "@/lib/db";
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
  let uid: string | null = null;
  if (isSupabaseConfigured()) {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    uid = data.user?.id ?? null;
  } else {
    uid = unsign((await cookies()).get(COOKIE)?.value);
  }
  if (!uid) return null;
  return one("profiles", { id: uid });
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

export async function signIn(email: string, password: string): Promise<{ error?: string }> {
  email = email.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  }
  const cred = await one("credentials", { email });
  if (!cred || !verifyPassword(password, cred.password_hash)) return { error: "Email or password is incorrect." };
  await setLocalSession(cred.user_id);
  return {};
}

export async function signUp(input: { name: string; email: string; password: string; role: Role }): Promise<{ error?: string; id?: string }> {
  const email = input.email.trim().toLowerCase();
  if (input.password.length < 8) return { error: "Use at least 8 characters for your password." };
  const roles: Role[] = input.role === "seller" ? ["seeker", "seller"] : ["seeker"];
  let id: string;
  if (isSupabaseConfigured()) {
    const admin = adminClient();
    const { data, error } = await admin.auth.admin.createUser({ email, password: input.password, email_confirm: true, user_metadata: { full_name: input.name } });
    if (error || !data.user) return { error: error?.message ?? "Could not create account." };
    id = data.user.id;
    await db.upsert("profiles", { ...baseProfile(id, input.name, email), roles }, ["id"]);
    const sb = await supabaseServer();
    const { error: e2 } = await sb.auth.signInWithPassword({ email, password: input.password });
    if (e2) return { error: e2.message };
  } else {
    if (await one("credentials", { email })) return { error: "An account with this email already exists — log in instead." };
    id = crypto.randomUUID();
    await db.insert("profiles", { ...baseProfile(id, input.name, email), roles });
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
    const sb = await supabaseServer();
    await sb.auth.signOut();
  }
  (await cookies()).delete(COOKIE);
}

export async function addRole(uid: string, role: Role) {
  const p = await one("profiles", { id: uid });
  if (!p || p.roles.includes(role)) return;
  await db.update("profiles", { id: uid }, { roles: [...p.roles, role] });
}
