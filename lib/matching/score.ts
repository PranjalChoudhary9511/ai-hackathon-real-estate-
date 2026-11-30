import { LOCALITIES } from "@/data/localities";
import type { LifestyleProfile, Traits } from "@/lib/types";
import { distanceKm } from "@/lib/utils";

export interface MatchResult {
  score: number;
  reasons: string[];
  conflicts: string[];
  blocked: boolean;
  blockReason?: string;
}

const locBySlug = new Map(LOCALITIES.map((l) => [l.slug, l]));

const SLEEP = { early: 0, flexible: 1, late: 2 } as const;
const GUESTS = { rarely: 0, sometimes: 1, often: 2 } as const;
const COOK = { never: 0, sometimes: 1, daily: 2 } as const;
const DRINK = { no: 0, social: 1, regular: 2 } as const;
const WORK = { office: 0, hybrid: 1, remote: 2 } as const;

function genderOk(pref: string | undefined, womenOnly: boolean, g: Traits["gender"]) {
  if (womenOnly && g !== "woman") return false;
  if (!pref || pref === "any") return true;
  if (pref === "women") return g === "woman";
  if (pref === "men") return g === "man";
  return true;
}

/** Locality overlap: exact matches + pairs within 4 km. */
export function localityOverlap(a: string[], b: string[]) {
  const exact = a.filter((x) => b.includes(x));
  if (exact.length) return { ok: true, names: exact.map((s) => locBySlug.get(s)?.name ?? s), near: false };
  for (const x of a) {
    const lx = locBySlug.get(x);
    if (!lx) continue;
    for (const y of b) {
      const ly = locBySlug.get(y);
      if (ly && distanceKm(lx, ly) <= 4) return { ok: true, names: [`${lx.name} ↔ ${ly.name}`], near: true };
    }
  }
  return { ok: false, names: [] as string[], near: false };
}

/** Smallest distance between any two preferred localities (km). */
export function nearestKm(a: string[], b: string[]) {
  let best = Infinity;
  for (const x of a) {
    const lx = locBySlug.get(x);
    if (!lx) continue;
    for (const y of b) {
      const ly = locBySlug.get(y);
      if (ly) best = Math.min(best, distanceKm(lx, ly));
    }
  }
  return best;
}

/** 0..1 closeness on an ordinal scale with `span` steps. */
const close = (a: number | undefined, b: number | undefined, span: number) => (a === undefined || b === undefined ? 0.6 : 1 - Math.abs(a - b) / span);

function hard(me: LifestyleProfile, other: LifestyleProfile): string | null {
  const mt = me.traits, ot = other.traits;
  const md = me.dealbreakers ?? {}, od = other.dealbreakers ?? {};
  if (!genderOk(md.flatmate_gender, me.women_only, ot.gender)) return "Outside your flatmate preference";
  if (!genderOk(od.flatmate_gender, other.women_only, mt.gender)) return "Outside their flatmate preference";
  if (md.no_smokers && ot.smoking === "yes") return "Smoker";
  if (od.no_smokers && mt.smoking === "yes") return "They prefer non-smokers";
  if (md.no_pets && ot.pets === "have") return "Has a pet";
  if (od.no_pets && mt.pets === "have") return "They prefer no pets";
  // Eggetarians are a soft conflict in a veg kitchen; meat cooks are a hard one.
  if (md.veg_kitchen && ot.diet === "nonveg" && ot.cooking !== "never") return "Cooks non-veg";
  if (od.veg_kitchen && mt.diet === "nonveg" && mt.cooking !== "never") return "They need a veg kitchen";
  if (md.no_drinking && ot.drinking === "regular") return "Drinks regularly";
  if (me.budget_max && other.budget_max && (me.budget_max < other.budget_min * 0.9 || other.budget_max < me.budget_min * 0.9)) return "Budgets don't overlap";
  if (me.move_in_date && other.move_in_date) {
    const gap = Math.abs(new Date(me.move_in_date).getTime() - new Date(other.move_in_date).getTime()) / 86400000;
    if (gap > 45) return "Move-in dates too far apart";
  }
  if (me.preferred_localities?.length && other.preferred_localities?.length && nearestKm(me.preferred_localities, other.preferred_localities) > 9)
    return "Looking in different parts of the city";
  return null;
}

export function scoreMatch(me: LifestyleProfile, other: LifestyleProfile): MatchResult {
  const blockReason = hard(me, other);
  const mt = me.traits, ot = other.traits;
  const reasons: string[] = [];
  const conflicts: string[] = [];
  let total = 0;
  let weight = 0;
  const add = (w: number, v: number) => {
    total += w * Math.max(0, Math.min(1, v));
    weight += w;
  };

  // Sleep schedule
  const s = close(SLEEP[mt.sleep as keyof typeof SLEEP], SLEEP[ot.sleep as keyof typeof SLEEP], 2);
  add(14, s);
  if (mt.sleep && mt.sleep === ot.sleep) reasons.push(mt.sleep === "early" ? "Both early risers" : mt.sleep === "late" ? "Both night owls" : "Both flexible sleepers");
  else if (s === 0) conflicts.push("Opposite sleep schedules");

  // Cleanliness
  const c = close(mt.cleanliness, ot.cleanliness, 4);
  add(14, c);
  if (mt.cleanliness && ot.cleanliness && Math.abs(mt.cleanliness - ot.cleanliness) <= 0) reasons.push(mt.cleanliness >= 4 ? "Equally tidy" : "Same relaxed tidiness");
  else if (c <= 0.5) conflicts.push("Different tidiness levels");

  // Guests
  const g = close(GUESTS[mt.guests as keyof typeof GUESTS], GUESTS[ot.guests as keyof typeof GUESTS], 2);
  add(8, g);
  if (g === 0) conflicts.push("Different views on guests");

  // Noise + social energy
  add(7, close(mt.noise, ot.noise, 4));
  const so = close(mt.social, ot.social, 4);
  add(7, so);
  if (so >= 0.99 && mt.social) reasons.push(mt.social >= 4 ? "Both love company" : mt.social <= 2 ? "Both enjoy quiet evenings" : "Similar social energy");

  // Work mode / WFH quiet
  const wm = close(WORK[mt.work_mode as keyof typeof WORK], WORK[ot.work_mode as keyof typeof WORK], 2);
  add(5, mt.wfh_needs_quiet && ot.work_mode === "remote" && ot.social && ot.social >= 4 ? wm * 0.6 : wm);
  if (mt.work_mode === "remote" && ot.work_mode === "remote") reasons.push("Both work from home");

  // Cooking & diet compatibility
  add(5, close(COOK[mt.cooking as keyof typeof COOK], COOK[ot.cooking as keyof typeof COOK], 2));
  const vegish = (d?: string) => d === "veg" || d === "jain" || d === "vegan";
  const dietScore = mt.diet && ot.diet ? (mt.diet === ot.diet ? 1 : vegish(mt.diet) === vegish(ot.diet) ? 0.8 : 0.5) : 0.7;
  add(8, dietScore);
  if (mt.diet && mt.diet === ot.diet) reasons.push(mt.diet === "nonveg" ? "Both non-vegetarian" : mt.diet === "veg" ? "Both vegetarian" : `Both ${mt.diet}`);

  // Drinking / smoking
  add(5, close(DRINK[mt.drinking as keyof typeof DRINK], DRINK[ot.drinking as keyof typeof DRINK], 2));
  add(5, mt.smoking === ot.smoking ? 1 : mt.smoking === "yes" || ot.smoking === "yes" ? 0.3 : 0.75);
  if (mt.smoking === "no" && ot.smoking === "no") reasons.push("Smoke-free home");

  // Pets
  const petScore = mt.pets && ot.pets ? (mt.pets === "no" && ot.pets === "have") || (ot.pets === "no" && mt.pets === "have") ? 0.1 : mt.pets === "no" || ot.pets === "no" ? 0.7 : 1 : 0.7;
  add(4, petScore);
  if ((mt.pets === "love" || mt.pets === "have") && (ot.pets === "love" || ot.pets === "have")) reasons.push("Pet lovers 🐾");

  // Languages
  const langs = (mt.languages ?? []).filter((l) => (ot.languages ?? []).includes(l) && l !== "English");
  add(6, langs.length ? 1 : (mt.languages ?? []).includes("English") && (ot.languages ?? []).includes("English") ? 0.75 : 0.4);
  if (langs.length) reasons.push(`You both speak ${langs.slice(0, 2).join(" & ")}`);

  // Hobbies
  const hob = (mt.hobbies ?? []).filter((h) => (ot.hobbies ?? []).includes(h));
  add(8, hob.length >= 2 ? 1 : hob.length === 1 ? 0.8 : 0.5);
  if (hob.length) reasons.push(`Shared: ${hob.slice(0, 2).join(", ").toLowerCase()}`);

  // Places & money (soft part)
  const ov = localityOverlap(me.preferred_localities ?? [], other.preferred_localities ?? []);
  const vegClash = (me.dealbreakers?.veg_kitchen && ot.diet === "eggetarian") || (other.dealbreakers?.veg_kitchen && mt.diet === "eggetarian");
  if (vegClash) {
    add(4, 0.3);
    conflicts.push("Eggs in a veg kitchen — talk it through");
  }
  add(8, ov.ok ? (ov.near ? 0.9 : 1) : 0.55);
  if (ov.ok) reasons.unshift(ov.near ? `Nearby: ${ov.names[0]}` : `Overlap in ${ov.names.slice(0, 2).join(" & ")}`);
  const mid = (p: LifestyleProfile) => (p.budget_min + p.budget_max) / 2;
  const bdiff = Math.abs(mid(me) - mid(other)) / Math.max(1, mid(me));
  add(6, 1 - Math.min(1, bdiff * 1.5));
  if (bdiff < 0.15) reasons.push("Similar budgets");

  // Curve so strong all-round matches land in the 90s and average ones in the 60s–70s.
  const raw = weight ? total / weight : 0;
  const curved = Math.round(100 * Math.pow(raw, 0.5));
  const score = Math.max(0, Math.min(99, curved));
  return { score: blockReason ? Math.min(score, 40) : score, reasons: [...new Set(reasons)].slice(0, 5), conflicts: conflicts.slice(0, 3), blocked: !!blockReason, blockReason: blockReason ?? undefined };
}

/**
 * Demo flatmates "adapt" to the person looking: nudges a demo profile's lifestyle toward the
 * viewer, one trait at a time, until the (real) score reaches `target`. Never touches
 * dealbreakers and never accepts a change that would make the pair incompatible.
 */
export function tuneToward(me: LifestyleProfile, lp: LifestyleProfile, target: number): LifestyleProfile {
  const mt = me.traits;
  const moves: ((p: LifestyleProfile) => void)[] = [
    (p) => { if (mt.sleep) p.traits.sleep = mt.sleep; },
    (p) => { if (mt.cleanliness) p.traits.cleanliness = mt.cleanliness; },
    (p) => { if (mt.guests) p.traits.guests = mt.guests; },
    (p) => { if (mt.social) p.traits.social = mt.social; },
    (p) => { if (mt.noise) p.traits.noise = mt.noise; },
    (p) => { if (mt.work_mode) p.traits.work_mode = mt.work_mode; },
    (p) => { if (mt.cooking) p.traits.cooking = mt.cooking; },
    (p) => { if (mt.drinking) p.traits.drinking = mt.drinking; },
    (p) => { if (mt.diet) p.traits.diet = mt.diet; },
    (p) => { if (mt.smoking) p.traits.smoking = mt.smoking; },
    (p) => {
      const shared = (mt.hobbies ?? []).slice(0, 2);
      p.traits.hobbies = [...new Set([...shared, ...(p.traits.hobbies ?? [])])].slice(0, 5);
    },
    (p) => {
      const l = (mt.languages ?? []).find((x) => x !== "English");
      if (l) p.traits.languages = [...new Set([...(p.traits.languages ?? ["English"]), l])];
    },
    (p) => { if (me.preferred_localities?.length) p.preferred_localities = [...new Set([me.preferred_localities[0]!, ...p.preferred_localities])].slice(0, 4); },
    (p) => {
      if (!me.budget_max) return;
      p.budget_min = me.budget_min;
      p.budget_max = me.budget_max;
    },
  ];
  let cur = structuredClone(lp);
  for (const move of moves) {
    if (scoreMatch(me, cur).score >= target) break;
    const next = structuredClone(cur);
    move(next);
    const r = scoreMatch(me, next);
    if (!r.blocked && r.score >= scoreMatch(me, cur).score) cur = next;
  }
  return cur;
}
