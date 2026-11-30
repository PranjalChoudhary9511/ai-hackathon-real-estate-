import type { FamilyMember, LifestyleProfile, Locality, Poi, Property, PropertyMetric } from "@/lib/types";
import { distanceKm } from "@/lib/utils";

export interface Destination {
  who: string;
  label: string;
  lat: number;
  lng: number;
}

export interface AggregatedNeeds {
  members: { name: string; relation: string; color: string }[];
  minBedrooms: number;
  needsLift: boolean;
  schools: boolean;
  hospital: boolean;
  vegKitchen: boolean;
  pets: boolean;
  quiet: boolean;
  gym: boolean;
  budget: number; // combined monthly budget for rent (0 = unknown)
  destinations: Destination[];
  softQuiet: number; // 0..1 averaged preference for a calm home
}

/** Merge the owner's own profile + family members into one set of needs: hard needs are unioned, soft ones averaged. */
export function aggregateNeeds(owner: LifestyleProfile | null, members: FamilyMember[], ownerName = "You"): AggregatedNeeds {
  const destinations: Destination[] = [];
  if (owner?.traits.commute_to) destinations.push({ who: ownerName, ...owner.traits.commute_to });
  for (const m of members) if (m.needs.commute_to) destinations.push({ who: m.name, ...m.needs.commute_to });
  const ownerBudget = owner?.budget_max ?? 0;
  const memberBudget = members.reduce((s, m) => s + (Number(m.needs.budget_share) || 0), 0);
  const quietVotes = [owner?.traits.noise !== undefined ? 1 - ((owner.traits.noise as number) - 1) / 4 : null, ...members.map((m) => (m.needs.quiet ? 1 : 0.4))].filter((x): x is number => x !== null);
  const explicitRooms = Math.max(0, ...members.map((m) => Number(m.needs.min_bedrooms) || 0));
  // You (+ spouse/partner) share one room; parents share one; everyone else gets their own — simple and explainable.
  const isPartner = (r: string) => /spouse|partner|wife|husband/i.test(r);
  const isParent = (r: string) => /parent|mother|father|mom|dad|grand/i.test(r);
  const others = members.filter((m) => !isPartner(m.relation) && !isParent(m.relation)).length;
  const inferredRooms = 1 + (members.some((m) => isParent(m.relation)) ? 1 : 0) + others;
  return {
    members: members.map((m) => ({ name: m.name, relation: m.relation, color: m.avatar_color })),
    minBedrooms: Math.max(explicitRooms, members.length ? inferredRooms : 1),
    needsLift: members.some((m) => m.needs.accessibility || (m.age ?? 0) >= 65),
    schools: members.some((m) => m.needs.schools_nearby || ((m.age ?? 99) < 16 && /son|daughter|child|kid/i.test(m.relation))),
    hospital: members.some((m) => m.needs.hospital_nearby || (m.age ?? 0) >= 60),
    vegKitchen: !!owner?.dealbreakers.veg_kitchen || members.some((m) => m.needs.veg_kitchen),
    pets: owner?.traits.pets === "have" || members.some((m) => m.needs.pets),
    quiet: members.some((m) => m.needs.quiet),
    gym: members.some((m) => m.needs.gym) || owner?.traits.fitness === "daily",
    budget: ownerBudget + memberBudget,
    destinations,
    softQuiet: quietVotes.length ? quietVotes.reduce((a, b) => a + b, 0) / quietVotes.length : 0.5,
  };
}

const truthy = (m?: PropertyMetric) => m?.value === true;

export interface FitResult {
  score: number;
  perMember: { name: string; score: number; notes: string[] }[];
  blockers: string[];
  highlights: string[];
}

/** Score how well a home fits the whole family (0–100), with a per-member breakdown. */
export function familyFit(agg: AggregatedNeeds, property: Property, metrics: Record<string, PropertyMetric>, locality: Locality, pois: Poi[] = [], ownerName = "You"): FitResult {
  const blockers: string[] = [];
  const highlights: string[] = [];
  let base = 100;

  // Bedrooms
  if (property.bhk && property.bhk < agg.minBedrooms) {
    blockers.push(`Needs ${agg.minBedrooms} bedrooms — this has ${property.bhk}`);
    base -= 30;
  } else if (property.bhk >= agg.minBedrooms) highlights.push(`${property.bhk} BHK fits everyone`);

  // Budget (rent only)
  if (agg.budget && property.intent === "rent") {
    const total = property.price + property.maintenance;
    if (total > agg.budget * 1.1) {
      blockers.push(`₹${Math.round((total - agg.budget) / 1000)}k over the family budget`);
      base -= Math.min(30, ((total - agg.budget) / agg.budget) * 60);
    } else highlights.push("Within the family budget");
  }

  // Lift / accessibility
  const hasLift = Number(metrics.lifts?.value ?? 0) > 0 || property.floor === 0;
  if (agg.needsLift && !hasLift) {
    blockers.push("No lift and not on the ground floor");
    base -= 20;
  }

  // Veg kitchen
  if (agg.vegKitchen && metrics.nonveg_allowed?.value === true) highlights.push("Non-veg allowed — set kitchen rules with flatmates");
  if (agg.pets && metrics.pets_allowed && metrics.pets_allowed.value === false) {
    blockers.push("Pets not allowed");
    base -= 25;
  }

  const near = (cat: Poi["category"]) => pois.filter((p) => p.category === cat).map((p) => distanceKm(p, property)).sort((a, b) => a - b)[0];
  const school = near("school");
  const hospital = near("hospital");
  if (agg.schools) {
    if (school !== undefined && school <= 2) highlights.push(`School ${school.toFixed(1)} km away`);
    else base -= 8;
  }
  if (agg.hospital) {
    if (hospital !== undefined && hospital <= 3) highlights.push(`Hospital ${hospital.toFixed(1)} km away`);
    else base -= 8;
  }
  if (agg.gym && !truthy(metrics.gym)) base -= 4;
  if (agg.quiet && Number(metrics.noise_db?.value ?? 55) > 62) base -= 6;

  // Per-member commute scores
  const perMember: FitResult["perMember"] = [];
  const allNames = [ownerName, ...agg.members.map((m) => m.name)];
  for (const name of allNames) {
    const notes: string[] = [];
    let s = 100;
    const dest = agg.destinations.find((d) => d.who === name);
    if (dest) {
      const km = distanceKm(dest, property);
      const mins = Math.round(km * 4 + 8); // rough Bangalore peak-hour drive
      notes.push(`${km.toFixed(1)} km to ${dest.label} (~${mins} min)`);
      s -= Math.max(0, Math.min(55, (km - 3) * 4.5));
    } else notes.push("No commute set");
    if (name !== ownerName) {
      const m = agg.members.find((x) => x.name === name);
      if (m && /parent|mother|father|grand/i.test(m.relation) && agg.needsLift && !hasLift) {
        s -= 25;
        notes.push("Stairs only");
      }
    }
    if (locality.metro_km <= 1) notes.push(`Metro ${locality.metro_km} km`);
    perMember.push({ name, score: Math.max(5, Math.round(s)), notes });
  }

  const commuteAvg = perMember.reduce((a, m) => a + m.score, 0) / perMember.length;
  const score = Math.max(5, Math.min(99, Math.round(base * 0.55 + commuteAvg * 0.45)));
  return { score, perMember, blockers, highlights };
}
