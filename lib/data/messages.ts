import "server-only";
import { db, newId, nowIso, one } from "@/lib/db";
import { ensureConversation } from "@/lib/data/people";
import { localityById } from "@/lib/data/properties";
import type { Message, Profile } from "@/lib/types";
import { priceLabel } from "@/lib/utils";

export interface InboxItem {
  id: string;
  kind: "flatmate" | "property";
  other: { id: string; name: string; avatar: string | null; verified: boolean };
  property: { slug: string; title: string; photo: string } | null;
  last: { body: string; mine: boolean; at: string } | null;
  awaitingReply: boolean;
}

export async function listConversations(user: Profile): Promise<InboxItem[]> {
  const convs = (await db.select("conversations", { contains: { participants: user.id } })).sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  if (!convs.length) return [];
  const otherIds = [...new Set(convs.map((c) => c.participants.find((p) => p !== user.id)!).filter(Boolean))];
  const propIds = convs.map((c) => c.property_id).filter((x): x is string => !!x);
  const [people, lps, props, msgs] = await Promise.all([
    db.select("profiles", { in: { id: otherIds } }),
    db.select("lifestyle_profiles", { in: { user_id: otherIds } }),
    propIds.length ? db.select("properties", { in: { id: propIds } }) : Promise.resolve([]),
    db.select("messages", { in: { conversation_id: convs.map((c) => c.id) }, order: { col: "created_at", asc: false } }),
  ]);
  return convs.map((c) => {
    const oid = c.participants.find((p) => p !== user.id) ?? user.id;
    const p = people.find((x) => x.id === oid);
    const prop = props.find((x) => x.id === c.property_id);
    const last = msgs.find((m) => m.conversation_id === c.id);
    return {
      id: c.id,
      kind: c.kind,
      other: { id: oid, name: p?.full_name ?? "Every Space member", avatar: lps.find((l) => l.user_id === oid)?.photos[0] ?? p?.avatar_url ?? null, verified: p?.kyc_status === "verified" },
      property: prop ? { slug: prop.slug, title: prop.title, photo: prop.cover_url } : null,
      last: last ? { body: last.body, mine: last.sender_id === user.id, at: last.created_at } : null,
      awaitingReply: !!last && last.sender_id !== user.id,
    };
  });
}

const CANNED_FLATMATE = [
  "Hey! Great to match 😊 Which areas are you looking at right now?",
  "That sounds good to me. Want to shortlist 3–4 flats on Every Space and visit together this weekend?",
  "Haha same! I'm pretty flexible on furnishing — mostly care about water supply and a quiet street.",
];
const CANNED_OWNER = [
  "Hi! Thanks for reaching out — yes, it's available. Feel free to pick a visit slot from the listing page.",
  "Sure. The water and power numbers on the listing were verified last week. Any other questions before your visit?",
  "Works for me. See you at the visit — please don't pay anything before you've seen the place.",
];

/** Demo personas reply once per user message, a few seconds later (triggered by polling). */
async function maybeDemoReply(convId: string, me: Profile, otherId: string, kind: "flatmate" | "property", msgs: Message[]) {
  const other = await one("profiles", { id: otherId });
  if (!other?.is_demo) return null;
  const last = msgs.at(-1);
  if (!last || last.sender_id !== me.id) return null;
  if (Date.now() - new Date(last.created_at).getTime() < 2500) return null;
  const theirReplies = msgs.filter((m) => m.sender_id === otherId).length;
  if (theirReplies >= 4) return null;
  const pool = kind === "flatmate" ? CANNED_FLATMATE : CANNED_OWNER;
  const body = pool[theirReplies % pool.length]!;
  const reply: Message = { id: newId(), conversation_id: convId, sender_id: otherId, body, created_at: nowIso() };
  await db.insert("messages", reply);
  await db.update("conversations", { id: convId }, { last_message_at: reply.created_at });
  return reply;
}

function demoPhone(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const d = String(h).padStart(9, "7").slice(0, 9);
  return `+91 9${d.slice(0, 4)} ${d.slice(4, 9)}`;
}

export async function getThread(user: Profile, convId: string) {
  const conv = await one("conversations", { id: convId });
  if (!conv || !conv.participants.includes(user.id)) return null;
  const otherId = conv.participants.find((p) => p !== user.id) ?? user.id;
  let msgs = await db.select("messages", { eq: { conversation_id: convId }, order: { col: "created_at" } });
  const reply = await maybeDemoReply(convId, user, otherId, conv.kind, msgs);
  if (reply) msgs = [...msgs, reply];
  const [other, lp, shares, property] = await Promise.all([
    one("profiles", { id: otherId }),
    one("lifestyle_profiles", { user_id: otherId }),
    db.select("contact_shares", { eq: { conversation_id: convId } }),
    conv.property_id ? one("properties", { id: conv.property_id }) : Promise.resolve(null),
  ]);
  const iShared = shares.some((s) => s.user_id === user.id);
  const theyShared = shares.some((s) => s.user_id === otherId);
  const revealed = iShared && theyShared && other ? { phone: other.phone ?? (other.is_demo ? `${demoPhone(other.id)} (demo)` : null), email: other.email } : null;
  return {
    conversation: conv,
    messages: msgs,
    other: { id: otherId, name: other?.full_name ?? "Every Space member", avatar: lp?.photos[0] ?? other?.avatar_url ?? null, verified: other?.kyc_status === "verified", response_rate: other?.response_rate ?? null, is_owner: !!property && property.owner_id === otherId },
    property: property ? { slug: property.slug, title: property.title, photo: property.cover_url, price: priceLabel(property), locality: localityById(property.locality_id)?.name ?? "" } : null,
    contact: { iShared, theyShared, revealed },
  };
}
export type Thread = NonNullable<Awaited<ReturnType<typeof getThread>>>;

export async function sendMessage(user: Profile, convId: string, body: string) {
  const conv = await one("conversations", { id: convId });
  if (!conv || !conv.participants.includes(user.id)) return { error: "Conversation not found." };
  const text = body.trim().slice(0, 2000);
  if (!text) return { error: "Message is empty." };
  const msg: Message = { id: newId(), conversation_id: convId, sender_id: user.id, body: text, created_at: nowIso() };
  await db.insert("messages", msg);
  await db.update("conversations", { id: convId }, { last_message_at: msg.created_at });
  return { message: msg };
}

export async function shareContact(user: Profile, convId: string) {
  const conv = await one("conversations", { id: convId });
  if (!conv || !conv.participants.includes(user.id)) return { error: "Conversation not found." };
  await db.upsert("contact_shares", { conversation_id: convId, user_id: user.id, created_at: nowIso() }, ["conversation_id", "user_id"]);
  // Demo personas reciprocate so the flow can be shown end to end.
  const otherId = conv.participants.find((p) => p !== user.id);
  const other = otherId ? await one("profiles", { id: otherId }) : null;
  if (other?.is_demo) await db.upsert("contact_shares", { conversation_id: convId, user_id: other.id, created_at: nowIso() }, ["conversation_id", "user_id"]);
  return { ok: true };
}

export async function startPropertyChat(user: Profile, propertyId: string) {
  const property = await one("properties", { id: propertyId });
  if (!property) return { error: "Listing not found." };
  if (property.owner_id === user.id) return { error: "This is your own listing." };
  const conv = await ensureConversation("property", user.id, property.owner_id, property.id);
  return { conversationId: conv.id };
}
