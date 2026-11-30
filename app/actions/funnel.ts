"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendLeadWelcome } from "@/lib/alerts";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { db, newId, nowIso, one } from "@/lib/db";
import type { LeadKind } from "@/lib/types";

const Params = z.record(z.string().max(40), z.string().max(200)).refine((p) => Object.keys(p).length <= 20);
const LeadInput = z.object({
  email: z.email().max(200),
  kind: z.enum(["search_alert", "owner_estimate"]),
  params: Params,
  source: z.string().startsWith("/").max(200),
});

/** Guest lead: search alert or owner estimate. Idempotent per email + kind + params. */
export async function captureLeadAction(input: { email: string; kind: LeadKind; params: Record<string, string>; source: string }): Promise<{ ok?: true; error?: string }> {
  const parsed = LeadInput.safeParse(input);
  if (!parsed.success) return { error: "That email doesn't look right — mind checking it?" };
  const { kind, params, source } = parsed.data;
  const email = parsed.data.email.trim().toLowerCase();
  const user = await getUser();
  const existing = await db.select("leads", { eq: { email, kind } });
  const same = existing.find((l) => JSON.stringify(l.params) === JSON.stringify(params));
  let lead = same;
  if (!lead) {
    [lead] = await db.insert("leads", { id: newId(), email, kind, params, source: source.split("?")[0]!, user_id: user?.id ?? null, created_at: nowIso(), confirmed_at: null, unsubscribed_at: null, last_sent_at: null });
  } else if (lead.unsubscribed_at) {
    // Asking again is a fresh opt-in; alerts still need re-confirming.
    await db.update("leads", { id: lead.id }, { unsubscribed_at: null, confirmed_at: null });
    lead = { ...lead, unsubscribed_at: null, confirmed_at: null };
  } else if (kind === "search_alert" && lead.confirmed_at) {
    return { ok: true }; // already set up — don't email again
  }
  const l = lead!;
  after(() => sendLeadWelcome(l));
  return { ok: true };
}

/** Signed-in users: save the current search so new matches show up in their dashboard. */
export async function saveSearchAction(input: { name: string; params: Record<string, string> }): Promise<{ ok?: true; needsLogin?: true; error?: string }> {
  const user = await getUser();
  if (!user) return { needsLogin: true };
  const params = Params.safeParse(input.params);
  if (!params.success) return { error: "Couldn't save this search." };
  const name = input.name.slice(0, 120) || "My search";
  const mine = await db.select("saved_searches", { eq: { user_id: user.id } });
  if (!mine.some((s) => JSON.stringify(s.params) === JSON.stringify(params.data))) {
    await db.insert("saved_searches", { id: newId(), user_id: user.id, name, params: params.data, created_at: nowIso() });
  }
  // "Alert me" while signed in: email alerts to the account address, already opted in by the click.
  if (user.email) {
    const email = user.email.toLowerCase();
    const alertParams = { ...params.data, label: name.charAt(0).toLowerCase() + name.slice(1), freq: "instant" };
    const existing = (await db.select("leads", { eq: { email, kind: "search_alert" } })).find((l) => JSON.stringify(l.params) === JSON.stringify(alertParams));
    if (!existing) await db.insert("leads", { id: newId(), email, kind: "search_alert", params: alertParams, source: "/search", user_id: user.id, created_at: nowIso(), confirmed_at: nowIso(), unsubscribed_at: null, last_sent_at: null });
    else if (existing.unsubscribed_at || !existing.confirmed_at) await db.update("leads", { id: existing.id }, { unsubscribed_at: null, confirmed_at: nowIso() });
  }
  revalidatePath("/dashboard");
  return { ok: true };
}

/** After sign-in, move a guest's on-device shortlist into their account. Never removes anything. */
export async function mergeGuestFavoritesAction(propertyIds: string[]): Promise<{ added: number }> {
  const user = await getUser();
  if (!user) return { added: 0 };
  const ids = [...new Set(propertyIds.filter((x) => typeof x === "string").slice(0, 50))];
  if (!ids.length) return { added: 0 };
  const live = new Set((await db.select("properties", { in: { id: ids } })).map((p) => p.id));
  let added = 0;
  for (const id of ids) {
    if (!live.has(id) || (await one("favorites", { user_id: user.id, property_id: id }))) continue;
    await db.insert("favorites", { user_id: user.id, property_id: id, created_at: nowIso() });
    added++;
  }
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/saved");
  return { added };
}
