import "server-only";
import { db, one } from "@/lib/db";
import { searchProperties, toCards, type ListingCard } from "@/lib/data/properties";
import { LOCALITIES } from "@/data/localities";
import type { Lead } from "@/lib/types";
import { sendEmail, siteUrl } from "@/lib/email/send";
import { alertConfirmEmail, newMatchesEmail, ownerEstimateEmail } from "@/lib/email/templates";
import { signToken } from "@/lib/email/tokens";

/**
 * Email side of the funnel.
 *  - Alerts are double opt-in: nothing but the confirmation goes out until they click it.
 *  - Every email carries a one-click unsubscribe; unsubscribed leads are never emailed.
 *  - At most 3 sign-up emails per address per day, so the form can't be used to spam someone.
 */

const META_KEYS = new Set(["label", "freq", "lo", "hi"]);
const DAY = 86400000;

export const searchParamsOf = (lead: Lead) => Object.fromEntries(Object.entries(lead.params).filter(([k]) => !META_KEYS.has(k)));
const searchUrl = (lead: Lead) => `${siteUrl()}/search?${new URLSearchParams(searchParamsOf(lead)).toString()}`;
const labelOf = (lead: Lead) => lead.params.label || "new homes in Bangalore";
const confirmUrl = (lead: Lead) => `${siteUrl()}/api/alerts/confirm?t=${signToken("confirm", lead.id)}`;
export const unsubscribeUrl = (lead: Lead) => `${siteUrl()}/alerts?t=${signToken("unsubscribe", lead.id)}`;
const oneClickUnsubscribeUrl = (lead: Lead) => `${siteUrl()}/api/alerts/unsubscribe?t=${signToken("unsubscribe", lead.id)}`;
const active = (l: Lead) => !l.unsubscribed_at;

async function markSent(lead: Lead) {
  await db.update("leads", { id: lead.id }, { last_sent_at: new Date().toISOString() });
}

/** Sign-up emails to one address in the last 24h (confirmations + estimates). */
async function recentSignupSends(email: string) {
  const all = await db.select("leads", { eq: { email } });
  return all.filter((l) => l.last_sent_at && Date.now() - new Date(l.last_sent_at).getTime() < DAY).length;
}

/** Called right after a lead is captured. Returns false if throttled or the send failed. */
export async function sendLeadWelcome(lead: Lead): Promise<boolean> {
  if (!active(lead)) return false;
  if ((await recentSignupSends(lead.email)) >= 3) return false;

  if (lead.kind === "owner_estimate") {
    const loc = LOCALITIES.find((l) => l.slug === lead.params.loc);
    const lo = Number(lead.params.lo);
    const hi = Number(lead.params.hi);
    if (!loc || !lo || !hi) return false;
    const mail = ownerEstimateEmail({ locality: loc.name, bhk: lead.params.bhk ?? "2", lo, hi, unsubscribeUrl: unsubscribeUrl(lead) });
    const r = await sendEmail({ to: lead.email, ...mail, unsubscribeUrl: oneClickUnsubscribeUrl(lead), tag: "owner_estimate" });
    if (r.ok) await markSent(lead);
    return r.ok;
  }

  // Search alert. Already confirmed (signed-in user) → no confirmation needed.
  if (lead.confirmed_at) return true;
  const { items } = await searchProperties(searchParamsOf(lead));
  const mail = alertConfirmEmail({ label: labelOf(lead), confirmUrl: confirmUrl(lead), unsubscribeUrl: unsubscribeUrl(lead), searchUrl: searchUrl(lead), matches: items.slice(0, 3), total: items.length });
  const r = await sendEmail({ to: lead.email, ...mail, unsubscribeUrl: oneClickUnsubscribeUrl(lead), tag: "alert_confirm" });
  if (r.ok) await markSent(lead);
  return r.ok;
}

export async function confirmLead(id: string) {
  const lead = await one("leads", { id });
  if (!lead) return null;
  if (!lead.confirmed_at) await db.update("leads", { id }, { confirmed_at: new Date().toISOString(), unsubscribed_at: null });
  return lead;
}

export async function unsubscribeLead(id: string) {
  const lead = await one("leads", { id });
  if (!lead) return null;
  // Unsubscribe the address from everything, not just this one alert — that's what people expect.
  const now = new Date().toISOString();
  for (const l of await db.select("leads", { eq: { email: lead.email } })) if (!l.unsubscribed_at) await db.update("leads", { id: l.id }, { unsubscribed_at: now });
  return lead;
}

async function liveAlerts(freq?: "instant" | "daily") {
  const leads = await db.select("leads", { eq: { kind: "search_alert" } });
  return leads.filter((l) => l.confirmed_at && active(l) && (!freq || (l.params.freq ?? "instant") === freq));
}

/** A listing just went live (approved / relisted): email confirmed instant alerts it matches. */
export async function notifyNewListing(propertyId: string) {
  const p = await one("properties", { id: propertyId });
  if (!p || p.status !== "live") return { sent: 0 };
  const [card] = await toCards([p]);
  if (!card) return { sent: 0 };
  let sent = 0;
  for (const lead of await liveAlerts("instant")) {
    const { items } = await searchProperties(searchParamsOf(lead));
    if (!items.some((i) => i.id === propertyId)) continue;
    const mail = newMatchesEmail({ label: labelOf(lead), cards: [card], unsubscribeUrl: unsubscribeUrl(lead), searchUrl: searchUrl(lead), digest: false });
    const r = await sendEmail({ to: lead.email, ...mail, unsubscribeUrl: oneClickUnsubscribeUrl(lead), tag: "alert_instant" });
    if (r.ok) {
      await markSent(lead);
      sent++;
    }
  }
  return { sent };
}

/** Daily digest: homes that went live since each lead's last email. Run by /api/cron/alerts. */
export async function runDailyDigest() {
  let sent = 0;
  let skipped = 0;
  for (const lead of await liveAlerts("daily")) {
    const since = new Date(lead.last_sent_at ?? lead.confirmed_at ?? lead.created_at).getTime();
    if (Date.now() - since < 20 * 3600000) {
      skipped++;
      continue; // at most one digest a day
    }
    const { items } = await searchProperties(searchParamsOf(lead));
    const fresh: ListingCard[] = items.filter((i) => new Date(i.created_at).getTime() > since);
    if (!fresh.length) {
      skipped++;
      continue; // no news, no email
    }
    const mail = newMatchesEmail({ label: labelOf(lead), cards: fresh, unsubscribeUrl: unsubscribeUrl(lead), searchUrl: searchUrl(lead), digest: true });
    const r = await sendEmail({ to: lead.email, ...mail, unsubscribeUrl: oneClickUnsubscribeUrl(lead), tag: "alert_digest" });
    if (r.ok) {
      await markSent(lead);
      sent++;
    }
  }
  return { sent, skipped };
}
