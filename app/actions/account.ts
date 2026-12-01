"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureProfileFields } from "@/lib/db/apply-schema";

export type AccountResult = { ok?: boolean; error?: string; website?: string | null };

export interface AccountInput {
  name: string;
  phone: string;
  avatar_url: string | null;
  company?: string;
  website?: string;
  city?: string;
  about?: string;
}

/** "example.com" → "https://example.com"; anything that isn't a plain http(s) address is rejected. */
function normalizeWebsite(raw: string): { value: string | null; error?: string } {
  const t = raw.trim();
  if (!t) return { value: null };
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withScheme);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) throw new Error("bad");
    return { value: u.toString().replace(/\/$/, "").slice(0, 200) };
  } catch {
    return { value: null, error: "That website address doesn't look right. Try something like yourbrand.com." };
  }
}

/** Updates the signed-in person's own details (name, phone, logo, company, website, city, about). Email is the login and stays fixed. */
export async function updateAccountAction(input: AccountInput): Promise<AccountResult> {
  const u = await getUser();
  if (!u) return { error: "Please log in again." };
  const name = input.name.trim().slice(0, 80);
  if (!name) return { error: "Your name can't be empty." };
  const phone = input.phone.replace(/[^\d+]/g, "").slice(0, 15) || null;
  if (phone && phone.replace(/\D/g, "").length < 10) return { error: "Enter a valid mobile number, or leave it blank." };
  const site = normalizeWebsite(input.website ?? "");
  if (site.error) return { error: site.error };
  // null removes the logo; a string must be a URL we issued (short, http(s) or our own upload route).
  const avatar = input.avatar_url === null ? null : input.avatar_url.length < 600 && /^(https?:\/\/|\/api\/uploads\/)/.test(input.avatar_url) ? input.avatar_url : u.avatar_url;
  const patch = {
    full_name: name,
    phone,
    avatar_url: avatar,
    company: (input.company ?? "").trim().slice(0, 80) || null,
    website: site.value,
    city: (input.city ?? "").trim().slice(0, 60) || null,
    about: (input.about ?? "").trim().slice(0, 500) || null,
  };
  try {
    await db.update("profiles", { id: u.id }, patch);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // The database predates the new profile columns: add them (idempotent) and retry once.
    if (!/column|schema cache/i.test(msg)) return { error: "We couldn't save that just now. Please try again." };
    const fixed = await ensureProfileFields();
    if (fixed.status !== "applied") return { error: "We couldn't save that just now. Please try again in a minute." };
    try {
      await db.update("profiles", { id: u.id }, patch);
    } catch {
      return { error: "We couldn't save that just now. Please try again in a minute." };
    }
  }
  revalidatePath("/", "layout");
  return { ok: true, website: site.value };
}
