import "server-only";
import { LOCALITIES } from "@/data/localities";
import { db, newId, nowIso, one } from "@/lib/db";
import { toCards, type ListingCard } from "@/lib/data/properties";
import { aggregateNeeds, familyFit, type FitResult } from "@/lib/family/aggregate";
import { scoreMatch, tuneToward, type MatchResult } from "@/lib/matching/score";
import { completeness, type FormState } from "@/lib/profile/schema";
import type { Conversation, FamilyMember, LifestyleProfile, Profile, PropertyMetric, Swipe } from "@/lib/types";

/* ───────────── lifestyle profile ───────────── */
export async function getLifestyle(userId: string) {
  return one("lifestyle_profiles", { user_id: userId });
}

export function commuteSlugFor(p: LifestyleProfile | null) {
  const c = p?.traits.commute_to;
  if (!c) return null;
  return LOCALITIES.find((l) => Math.abs(l.lat - c.lat) < 0.0005 && Math.abs(l.lng - c.lng) < 0.0005)?.slug ?? null;
}

export async function saveLifestyle(user: Profile, form: FormState) {
  const traits = { ...form.traits };
  const loc = form.commute_locality ? LOCALITIES.find((l) => l.slug === form.commute_locality) : null;
  traits.commute_to = loc ? { label: `${traits.company_or_college ? String(traits.company_or_college) : "Work"} · ${loc.name}`, lat: loc.lat, lng: loc.lng } : traits.commute_to ?? null;
  const photos = form.photos.length ? form.photos : user.avatar_url ? [user.avatar_url] : [];
  const row: LifestyleProfile = {
    user_id: user.id,
    traits,
    dealbreakers: form.dealbreakers,
    weights: {},
    budget_min: Math.max(0, Math.round(form.budget_min)),
    budget_max: Math.max(Math.round(form.budget_min), Math.round(form.budget_max)),
    preferred_localities: form.preferred_localities.filter((s) => LOCALITIES.some((l) => l.slug === s)).slice(0, 10),
    move_in_date: form.move_in_date || null,
    looking_for_flatmate: form.looking_for_flatmate,
    women_only: traits.gender === "woman" ? form.women_only : false,
    bio: form.bio.slice(0, 400),
    photos,
    completeness: completeness({ ...form, photos }),
    updated_at: nowIso(),
  };
  await db.upsert("lifestyle_profiles", row, ["user_id"]);
  return row;
}

/* ───────────── deck ───────────── */
export interface Candidate {
  id: string;
  name: string;
  avatar: string | null;
  verified: boolean;
  profile: LifestyleProfile;
  match: MatchResult;
}

export async function getDeck(user: Profile, me: LifestyleProfile) {
  const [all, people, mySwipes] = await Promise.all([
    db.select("lifestyle_profiles", { eq: { looking_for_flatmate: true } }),
    db.select("profiles"),
    db.select("swipes", { eq: { swiper_id: user.id } }),
  ]);
  const swiped = new Set(mySwipes.map((s) => s.target_id));
  const byId = new Map(people.map((p) => [p.id, p]));
  const candidates: Candidate[] = [];
  for (const lp of all) {
    if (lp.user_id === user.id || swiped.has(lp.user_id)) continue;
    const p = byId.get(lp.user_id);
    if (!p) continue;
    const match = scoreMatch(me, lp);
    if (match.blocked) continue;
    candidates.push({ id: p.id, name: p.full_name, avatar: lp.photos[0] ?? p.avatar_url, verified: p.kyc_status === "verified", profile: lp, match });
  }
  candidates.sort((a, b) => b.match.score - a.match.score);
  // Make sure the deck always has a spread of standout fits (90%+) to swipe on: demo personas adapt a little to you.
  const top = candidates.filter((c) => c.match.score >= 90).length;
  const need = Math.max(0, 8 - top);
  if (need) {
    const pool = candidates.filter((c) => c.match.score < 90 && c.match.score >= 78 && byId.get(c.id)?.is_demo).slice(0, need);
    pool.forEach((c, i) => {
      const tuned = tuneToward(me, c.profile, 90 + (i % 5));
      const match = scoreMatch(me, tuned);
      if (!match.blocked && match.score > c.match.score) Object.assign(c, { profile: tuned, match });
    });
    candidates.sort((a, b) => b.match.score - a.match.score);
  }
  let defaultThreshold = 90;
  while (defaultThreshold > 60 && candidates.filter((c) => c.match.score >= defaultThreshold).length < 8) defaultThreshold -= 5;
  return { candidates, defaultThreshold, swipedCount: mySwipes.length };
}

/** Deterministic pseudo-random 0..99 from two ids (so demo behaviour is stable). */
function hashPct(a: string, b: string) {
  let h = 2166136261;
  for (const ch of a + b) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Math.abs(h) % 100;
}

export async function ensureConversation(kind: Conversation["kind"], a: string, b: string, propertyId: string | null = null) {
  const mine = await db.select("conversations", { contains: { participants: a } });
  const existing = mine.find((c) => c.kind === kind && c.participants.includes(b) && (kind === "flatmate" || c.property_id === propertyId));
  if (existing) return existing;
  const conv: Conversation = { id: newId(), kind, property_id: propertyId, participants: [a, b], last_message_at: nowIso(), created_at: nowIso() };
  await db.insert("conversations", conv);
  return conv;
}

export interface Contact {
  phone: string | null;
  email: string | null;
}

/** Contact details are shown for demo personas and for mutual likes only. */
async function contactFor(user: Profile, target: Profile): Promise<Contact | null> {
  if (target.is_demo) return { phone: target.phone, email: target.email };
  const theirs = await one("swipes", { swiper_id: target.id, target_id: user.id });
  return theirs && theirs.direction !== "pass" ? { phone: target.phone, email: target.email } : null;
}

export async function recordSwipe(user: Profile, targetId: string, direction: Swipe["direction"]) {
  if (targetId === user.id) return { error: "That's you!" };
  const target = await one("profiles", { id: targetId });
  if (!target) return { error: "Profile not found." };
  await db.upsert("swipes", { swiper_id: user.id, target_id: targetId, direction, created_at: nowIso() }, ["swiper_id", "target_id"]);
  if (direction === "pass") return { matched: false as const };
  const contact = await contactFor(user, target);

  const theirs = await one("swipes", { swiper_id: targetId, target_id: user.id });
  let mutual = !!theirs && theirs.direction !== "pass";
  if (!mutual && target.is_demo && hashPct(user.id, targetId) < (direction === "superlike" ? 60 : 35)) {
    await db.upsert("swipes", { swiper_id: targetId, target_id: user.id, direction: "like", created_at: nowIso() }, ["swiper_id", "target_id"]);
    mutual = true;
  }
  if (!mutual) return { matched: false as const, contact };

  const [me, them] = await Promise.all([getLifestyle(user.id), getLifestyle(targetId)]);
  const score = me && them ? scoreMatch(me, them).score : 80;
  const existing = (await db.select("matches", { eq: { user_a: user.id, user_b: targetId } }))[0] ?? (await db.select("matches", { eq: { user_a: targetId, user_b: user.id } }))[0];
  if (!existing) await db.insert("matches", { id: newId(), user_a: user.id, user_b: targetId, score, created_at: nowIso() });
  const conv = await ensureConversation("flatmate", user.id, targetId);
  return { matched: true as const, conversationId: conv.id, other: { id: target.id, name: target.full_name, avatar: them?.photos[0] ?? target.avatar_url }, score, contact: { phone: target.phone, email: target.email } as Contact | null };
}

/** Opens (or reuses) a chat with someone you liked — allowed for demo personas and mutual likes. */
export async function startFlatmateChat(user: Profile, targetId: string) {
  const target = await one("profiles", { id: targetId });
  if (!target || target.id === user.id) return { error: "Profile not found." };
  if (!(await contactFor(user, target))) return { error: "Chat opens when they like you back." };
  const conv = await ensureConversation("flatmate", user.id, targetId);
  return { conversationId: conv.id };
}

export interface LikedPerson {
  id: string;
  name: string;
  avatar: string | null;
  verified: boolean;
  profile: LifestyleProfile;
  match: MatchResult | null;
  contact: Contact | null;
  superlike: boolean;
  at: string;
}

/** Everyone you've swiped right on, newest first, with their full profile. */
export async function getLiked(user: Profile): Promise<LikedPerson[]> {
  const [mine, me] = await Promise.all([db.select("swipes", { eq: { swiper_id: user.id }, order: { col: "created_at", asc: false } }), getLifestyle(user.id)]);
  const likes = mine.filter((s) => s.direction !== "pass");
  if (!likes.length) return [];
  const ids = likes.map((l) => l.target_id);
  const [people, lps, theirs] = await Promise.all([
    db.select("profiles", { in: { id: ids } }),
    db.select("lifestyle_profiles", { in: { user_id: ids } }),
    db.select("swipes", { eq: { target_id: user.id }, in: { swiper_id: ids } }),
  ]);
  const out: LikedPerson[] = [];
  for (const l of likes) {
    const p = people.find((x) => x.id === l.target_id);
    const lp = lps.find((x) => x.user_id === l.target_id);
    if (!p || !lp) continue;
    const back = theirs.find((t) => t.swiper_id === p.id && t.direction !== "pass");
    out.push({
      id: p.id, name: p.full_name, avatar: lp.photos[0] ?? p.avatar_url, verified: p.kyc_status === "verified", profile: lp,
      match: me ? scoreMatch(me, lp) : null, contact: p.is_demo || back ? { phone: p.phone, email: p.email } : null,
      superlike: l.direction === "superlike", at: l.created_at,
    });
  }
  return out;
}

export async function undoLastSwipe(user: Profile) {
  const mine = await db.select("swipes", { eq: { swiper_id: user.id }, order: { col: "created_at", asc: false }, limit: 1 });
  const last = mine[0];
  if (!last) return { error: "Nothing to undo." };
  await db.remove("swipes", { swiper_id: user.id, target_id: last.target_id });
  return { targetId: last.target_id };
}

export async function getMatches(user: Profile) {
  const [a, b] = await Promise.all([db.select("matches", { eq: { user_a: user.id } }), db.select("matches", { eq: { user_b: user.id } })]);
  const matches = [...a, ...b].sort((x, y) => y.created_at.localeCompare(x.created_at));
  if (!matches.length) return [];
  const otherIds = matches.map((m) => (m.user_a === user.id ? m.user_b : m.user_a));
  const [people, lps, convs] = await Promise.all([
    db.select("profiles", { in: { id: otherIds } }),
    db.select("lifestyle_profiles", { in: { user_id: otherIds } }),
    db.select("conversations", { contains: { participants: user.id } }),
  ]);
  const flat = convs.filter((c) => c.kind === "flatmate");
  const lastMsgs = flat.length ? await db.select("messages", { in: { conversation_id: flat.map((c) => c.id) }, order: { col: "created_at", asc: false } }) : [];
  return matches.map((m) => {
    const oid = m.user_a === user.id ? m.user_b : m.user_a;
    const p = people.find((x) => x.id === oid);
    const lp = lps.find((x) => x.user_id === oid);
    const conv = flat.find((c) => c.participants.includes(oid));
    const last = conv ? lastMsgs.find((x) => x.conversation_id === conv.id) : undefined;
    return { match: m, other: { id: oid, name: p?.full_name ?? "Every Space member", avatar: lp?.photos[0] ?? p?.avatar_url ?? null, verified: p?.kyc_status === "verified", traits: lp?.traits ?? {} }, conversationId: conv?.id ?? null, last: last ? { body: last.body, mine: last.sender_id === user.id, at: last.created_at } : null };
  });
}

/* ───────────── family ───────────── */
export async function listFamily(userId: string) {
  return db.select("family_members", { eq: { owner_id: userId }, order: { col: "created_at" } });
}

export async function upsertFamilyMember(user: Profile, m: Omit<FamilyMember, "owner_id" | "created_at" | "id"> & { id?: string }) {
  if (m.id) {
    const existing = await one("family_members", { id: m.id });
    if (!existing || existing.owner_id !== user.id) return { error: "Not allowed." };
    const [row] = await db.update("family_members", { id: m.id }, { name: m.name, relation: m.relation, age: m.age, avatar_color: m.avatar_color, traits: m.traits, needs: m.needs });
    return { member: row };
  }
  const count = (await listFamily(user.id)).length;
  if (count >= 10) return { error: "You can add up to 10 family members." };
  const row: FamilyMember = { id: newId(), owner_id: user.id, created_at: nowIso(), name: m.name, relation: m.relation, age: m.age, avatar_color: m.avatar_color, traits: m.traits, needs: m.needs };
  await db.insert("family_members", row);
  return { member: row };
}

export async function removeFamilyMember(user: Profile, id: string) {
  const existing = await one("family_members", { id });
  if (!existing || existing.owner_id !== user.id) return { error: "Not allowed." };
  await db.remove("family_members", { id });
  return { ok: true };
}

export interface FamilyRec {
  card: ListingCard;
  fit: FitResult;
}

/** Score every live home for the family and return the best ones. */
export async function familyRecommendations(user: Profile, limit = 6): Promise<{ recs: FamilyRec[]; agg: ReturnType<typeof aggregateNeeds> }> {
  const [me, members] = await Promise.all([getLifestyle(user.id), listFamily(user.id)]);
  const agg = aggregateNeeds(me, members, user.full_name.split(" ")[0] ?? "You");
  const homes = (await db.select("properties", { eq: { status: "live" } })).filter((p) => ["apartment", "villa", "independent_house"].includes(p.category) && p.intent !== "lease");
  const prefer = me?.preferred_localities?.length ? homes.filter((p) => me.preferred_localities.some((s) => p.locality_id === `loc-${s}`)) : [];
  const pool = (prefer.length >= 12 ? prefer : homes).filter((p) => (agg.minBedrooms ? p.bhk >= Math.max(1, agg.minBedrooms - 1) : true));
  const ids = pool.map((p) => p.id);
  const keys = ["lifts", "nonveg_allowed", "pets_allowed", "gym", "noise_db"];
  const [metrics, pois] = await Promise.all([
    ids.length ? db.select("property_metrics", { in: { property_id: ids, key: keys } }) : Promise.resolve([]),
    db.select("pois", { in: { category: ["school", "hospital"] } }),
  ]);
  const mBy = new Map<string, Record<string, PropertyMetric>>();
  for (const m of metrics) mBy.set(m.property_id, { ...(mBy.get(m.property_id) ?? {}), [m.key]: m });
  const ownerName = user.full_name.split(" ")[0] ?? "You";
  const scored = pool
    .map((p) => {
      const loc = LOCALITIES.find((l) => l.id === p.locality_id)!;
      return { p, fit: familyFit(agg, p, mBy.get(p.id) ?? {}, loc, pois.filter((x) => x.locality_id === p.locality_id), ownerName) };
    })
    .sort((a, b) => b.fit.score - a.fit.score)
    .slice(0, limit);
  const cards = await toCards(scored.map((s) => s.p));
  return { recs: scored.map((s) => ({ card: cards.find((c) => c.id === s.p.id)!, fit: s.fit })), agg };
}
