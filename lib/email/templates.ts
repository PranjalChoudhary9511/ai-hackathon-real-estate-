import "server-only";
import type { ListingCard } from "@/lib/data/properties";
import { formatINR, priceLabel } from "@/lib/utils";
import { siteUrl } from "./send";

/* Email-safe HTML: tables + inline styles. Every user-supplied string goes through esc(). */

const C = { ink: "#0e0e10", muted: "#6b6b73", line: "#e6e3de", sand: "#f6f3ee", terra: "#c2562f", cubbon: "#2e6b52" };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function button(href: string, label: string, color = C.terra) {
  return `<a href="${esc(href)}" style="display:inline-block;background:${color};color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:10px">${esc(label)}</a>`;
}

function layout({ preheader, body, footer }: { preheader: string; body: string; footer: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Basera</title></head>
<body style="margin:0;background:${C.sand};font-family:${FONT};color:${C.ink}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:16px;border:1px solid ${C.line}">
<tr><td style="padding:24px 28px 0"><a href="${siteUrl()}" style="font-size:20px;font-weight:700;color:${C.ink};text-decoration:none">basera</a></td></tr>
<tr><td style="padding:16px 28px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
</table>
<p style="max-width:560px;margin:16px auto 0;font-size:12px;line-height:1.6;color:${C.muted}">${footer}</p>
</td></tr></table></body></html>`;
}

function listingRow(c: ListingCard) {
  const url = `${siteUrl()}/property/${c.slug}`;
  const photo = (c.photos[0] ?? "").replace("w=1600", "w=480");
  return `<tr><td style="padding:10px 0;border-top:1px solid ${C.line}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="112" valign="top"><a href="${esc(url)}"><img src="${esc(photo)}" width="104" height="78" alt="" style="display:block;border-radius:8px;object-fit:cover"></a></td>
<td valign="top" style="font-size:14px;line-height:1.45"><a href="${esc(url)}" style="color:${C.ink};font-weight:600;text-decoration:none">${esc(c.title)}</a><br>
<span style="color:${C.muted}">${esc(c.locality.name)}${c.verified ? " · ✓ Verified" : ""}${c.scenes ? " · 360° tour" : ""}</span><br>
<b>${esc(priceLabel(c))}</b> <span style="color:${C.cubbon}">· ₹0 brokerage</span></td>
</tr></table></td></tr>`;
}

const listingTable = (cards: ListingCard[]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px">${cards.map(listingRow).join("")}</table>`;
const listingText = (cards: ListingCard[]) => cards.map((c) => `- ${c.title} (${c.locality.name}) — ${priceLabel(c)}\n  ${siteUrl()}/property/${c.slug}`).join("\n");

/* ── 1. Alert sign-up: confirm (double opt-in) + what matches right now ── */
export function alertConfirmEmail({ label, confirmUrl, unsubscribeUrl, searchUrl, matches, total }: { label: string; confirmUrl: string; unsubscribeUrl: string; searchUrl: string; matches: ListingCard[]; total: number }) {
  const subject = `Confirm your Basera alert: ${label}`;
  const body = `<h1 style="font-size:22px;line-height:1.3;margin:0 0 8px">One tap to switch on your alert</h1>
<p style="margin:0 0 18px;color:${C.muted}">You asked us to email you when a new verified home matching <b style="color:${C.ink}">${esc(label)}</b> goes live. Confirm it's you and we'll start.</p>
<p style="margin:0 0 24px">${button(confirmUrl, "Confirm my alert")}</p>
${matches.length ? `<p style="margin:0;font-weight:600">While you wait — ${total} home${total === 1 ? "" : "s"} match right now</p>${listingTable(matches)}<p style="margin:12px 0 0"><a href="${esc(searchUrl)}" style="color:${C.terra};font-weight:600">See all ${total} →</a></p>` : ""}`;
  const footer = `Didn't ask for this? Ignore this email and you won't hear from us again. · <a href="${esc(unsubscribeUrl)}" style="color:${C.muted}">Unsubscribe</a>`;
  const text = `Confirm your Basera alert for ${label}:\n${confirmUrl}\n\n${matches.length ? `${total} homes match right now:\n${listingText(matches)}\n\nSee all: ${searchUrl}\n\n` : ""}Didn't ask for this? Ignore this email. Unsubscribe: ${unsubscribeUrl}`;
  return { subject, html: layout({ preheader: `Confirm to get new ${label} the day they go live.`, body, footer }), text };
}

/* ── 2. New matches (instant or daily digest) ── */
export function newMatchesEmail({ label, cards, unsubscribeUrl, searchUrl, digest }: { label: string; cards: ListingCard[]; unsubscribeUrl: string; searchUrl: string; digest: boolean }) {
  const n = cards.length;
  const first = cards[0]!;
  const subject = n === 1 ? `New: ${first.title} in ${first.locality.name} — ${priceLabel(first)}` : `${n} new homes for ${label}`;
  const body = `<h1 style="font-size:22px;line-height:1.3;margin:0 0 8px">${n === 1 ? "A new home just went live" : `${n} new homes ${digest ? "since yesterday" : "just went live"}`}</h1>
<p style="margin:0 0 6px;color:${C.muted}">Matching your alert for <b style="color:${C.ink}">${esc(label)}</b>. Every one is owner-listed, toured and checked by our team.</p>
${listingTable(cards.slice(0, 6))}
<p style="margin:18px 0 0">${button(`${siteUrl()}/property/${first.slug}#visit`, n === 1 ? "Book a free visit" : "See the first one")}</p>
${n > 1 ? `<p style="margin:12px 0 0"><a href="${esc(searchUrl)}" style="color:${C.terra};font-weight:600">See all matches →</a></p>` : ""}`;
  const footer = `You're getting this because you set up an alert for ${esc(label)} on Basera. · <a href="${esc(unsubscribeUrl)}" style="color:${C.muted}">Unsubscribe in one click</a>`;
  const text = `New on Basera for ${label}:\n${listingText(cards.slice(0, 6))}\n\nAll matches: ${searchUrl}\nUnsubscribe: ${unsubscribeUrl}`;
  return { subject, html: layout({ preheader: `${priceLabel(first)} · ${first.locality.name} · ₹0 brokerage`, body, footer }), text };
}

/* ── 3. Owner rent estimate + listing checklist ── */
const CHECKLIST = [
  "Shoot photos in daylight, one room at a time — our AI tags them by room.",
  "Capture a 360° photo of each room with your phone's panorama/sphere mode.",
  "Note water source and supply hours, and how often power goes in summer.",
  "Keep khata/sale deed or electricity bill handy for ownership verification.",
  "Decide house rules (pets, guests, food) up front — it filters out mismatches.",
  "Open 2–3 weekly visit windows; seekers book them directly, no calls.",
];

export function ownerEstimateEmail({ locality, bhk, lo, hi, unsubscribeUrl }: { locality: string; bhk: string; lo: number; hi: number; unsubscribeUrl: string }) {
  const subject = `Your rent estimate: ${bhk} BHK in ${locality}`;
  const listUrl = `${siteUrl()}/sell/new`;
  const body = `<h1 style="font-size:22px;line-height:1.3;margin:0 0 8px">Your ${esc(bhk)} BHK in ${esc(locality)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand};border-radius:12px;margin:12px 0 18px"><tr><td style="padding:18px 20px">
<p style="margin:0;font-size:13px;color:${C.muted}">Typical monthly rent</p>
<p style="margin:2px 0 0;font-size:26px;font-weight:700">${formatINR(lo)} – ${formatINR(hi)}</p>
<p style="margin:6px 0 0;font-size:13px;color:${C.muted}">Based on Basera's average for ${esc(locality)}. Floor, furnishing and condition move it within the range.</p>
</td></tr></table>
<p style="margin:0 0 8px;font-weight:600">Your listing checklist</p>
<ol style="margin:0 0 20px;padding-left:20px;color:${C.ink}">${CHECKLIST.map((c) => `<li style="margin:0 0 6px">${c}</li>`).join("")}</ol>
<p style="margin:0">${button(listUrl, "List it free in 10 minutes")}</p>
<p style="margin:14px 0 0;font-size:13px;color:${C.muted}">No brokerage, no spam calls — verified seekers book the visit slots you choose.</p>`;
  const footer = `You asked for this estimate on Basera. This is a one-off email. · <a href="${esc(unsubscribeUrl)}" style="color:${C.muted}">Don't email me again</a>`;
  const text = `Your rent estimate: ${bhk} BHK in ${locality}\n${formatINR(lo)} – ${formatINR(hi)} per month\n\nListing checklist:\n${CHECKLIST.map((c, i) => `${i + 1}. ${c}`).join("\n")}\n\nList it free: ${listUrl}\nDon't email me again: ${unsubscribeUrl}`;
  return { subject, html: layout({ preheader: `${formatINR(lo)} – ${formatINR(hi)}/mo, plus a 6-step listing checklist.`, body, footer }), text };
}
