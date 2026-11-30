import { AlertTriangle, Check, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { db, one } from "@/lib/db";
import { getLifestyle, listFamily } from "@/lib/data/people";
import { localityById } from "@/lib/data/properties";
import { aggregateNeeds, familyFit } from "@/lib/family/aggregate";
import { Ring } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import type { LifestyleProfile, Property, PropertyMetric } from "@/lib/types";
import { distanceKm, formatINR } from "@/lib/utils";

/** Personal fit of one listing against the viewer's lifestyle profile. */
function personalFit(me: LifestyleProfile, p: Property, m: Record<string, PropertyMetric>) {
  const good: string[] = [];
  const bad: string[] = [];
  let score = 100;
  const commercial = ["office", "coworking", "retail"].includes(p.category);
  const shared = p.category === "pg" || p.category === "coliving";

  // Budget: rentals compare per-person share (rough split for multi-BHK when looking for a flatmate)
  if (p.intent !== "sale" && me.budget_max) {
    const people = shared ? 1 : me.looking_for_flatmate ? Math.max(1, p.bhk) : 1;
    const share = (p.price + p.maintenance) / people;
    if (share <= me.budget_max) good.push(`${formatINR(share)}/mo ${people > 1 ? "per person " : ""}fits your budget`);
    else {
      bad.push(`${formatINR(share - me.budget_max)} over your budget${people > 1 ? " per person" : ""}`);
      score -= Math.min(35, ((share - me.budget_max) / me.budget_max) * 70);
    }
  }
  // Locality
  const loc = localityById(p.locality_id);
  if (me.preferred_localities.length && loc) {
    if (me.preferred_localities.includes(loc.slug)) good.push(`In ${loc.name}, on your list`);
    else score -= 8;
  }
  // Food
  const diet = me.traits.diet;
  if ((diet === "nonveg" || diet === "eggetarian") && m.nonveg_allowed?.value === false) {
    bad.push("Non-veg cooking not allowed");
    score -= 25;
  } else if (diet === "nonveg" && m.nonveg_allowed?.value === true) good.push("Non-veg cooking allowed");
  if (me.dealbreakers.veg_kitchen && m.nonveg_allowed?.value === false) good.push("Veg-only home");
  // Pets
  if (me.traits.pets === "have") {
    if (m.pets_allowed?.value === false) {
      bad.push("Pets not allowed");
      score -= 30;
    } else if (m.pets_allowed?.value === true) good.push("Your pet is welcome");
  }
  // Smoking
  if (me.traits.smoking === "yes" && m.smoking_allowed?.value === false) {
    bad.push("No smoking on premises");
    score -= 10;
  }
  // Commute
  const c = me.traits.commute_to;
  if (c) {
    const km = distanceKm(c, p);
    const mins = Math.round(km * 4 + 8);
    if (km <= 6) good.push(`${km.toFixed(1)} km to ${c.label.split(" · ")[0]} (~${mins} min)`);
    else {
      bad.push(`${km.toFixed(1)} km to ${c.label.split(" · ")[0]} (~${mins} min at peak)`);
      score -= Math.min(25, (km - 6) * 2.5);
    }
  }
  // WFH quiet & furnishing
  if (me.traits.wfh_needs_quiet && Number(m.noise_db?.value ?? 50) > 62) {
    bad.push(`Busy street (${m.noise_db?.value} dB) — tough for calls`);
    score -= 6;
  }
  if (!commercial && me.traits.furnishing && me.traits.furnishing !== "any" && me.traits.furnishing !== p.furnishing) score -= 4;
  return { score: Math.max(5, Math.min(99, Math.round(score))), good: good.slice(0, 4), bad: bad.slice(0, 3) };
}

export async function FitPanel({ propertyId }: { propertyId: string }) {
  const user = await getUser();
  if (!user) return null;
  const property = await one("properties", { id: propertyId });
  if (!property) return null;
  const [me, members] = await Promise.all([getLifestyle(user.id), listFamily(user.id)]);
  const keys = ["nonveg_allowed", "pets_allowed", "smoking_allowed", "noise_db", "lifts", "gym"];
  const metricRows = await db.select("property_metrics", { eq: { property_id: propertyId }, in: { key: keys } });
  const metrics = Object.fromEntries(metricRows.map((r) => [r.key, r])) as Record<string, PropertyMetric>;
  const locality = localityById(property.locality_id);

  if (!me && !members.length) {
    return (
      <div className="rounded-[16px] border border-line bg-white p-5">
        <p className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4 text-terra" /> See how this home fits you</p>
        <p className="mt-1.5 text-sm text-muted">Build your lifestyle profile (2 minutes, or just chat) and every listing shows a personal fit score — budget, commute, food rules, pets.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ButtonLink href="/onboarding" size="sm" variant="accent">Build my profile</ButtonLink>
          <ButtonLink href="/dashboard/family" size="sm" variant="outline"><Users className="h-4 w-4" /> Add family</ButtonLink>
        </div>
      </div>
    );
  }

  const personal = me ? personalFit(me, property, metrics) : null;
  const pois = locality && members.length ? await db.select("pois", { eq: { locality_id: locality.id } }) : [];
  const fam = members.length && locality ? familyFit(aggregateNeeds(me, members, user.full_name.split(" ")[0] ?? "You"), property, metrics, locality, pois, user.full_name.split(" ")[0] ?? "You") : null;

  return (
    <div className="space-y-5 rounded-[16px] border border-line bg-white p-5">
      {personal ? (
        <div>
          <div className="flex items-center gap-4">
            <Ring value={personal.score} size={60} />
            <div>
              <p className="eyebrow">Your fit</p>
              <p className="font-semibold">{personal.score >= 85 ? "Great match for how you live" : personal.score >= 65 ? "Good match, with trade-offs" : "Probably not right for you"}</p>
            </div>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {personal.good.map((g) => (
              <li key={g} className="flex gap-2 text-ink-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-cubbon" /> {g}</li>
            ))}
            {personal.bad.map((b) => (
              <li key={b} className="flex gap-2 text-ink-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-marigold" /> {b}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted">
          <Link href="/onboarding" className="font-semibold text-terra underline-offset-2 hover:underline">Build your profile</Link> to see your personal fit.
        </p>
      )}

      <div className="border-t border-line pt-4">
        {fam ? (
          <>
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-terra" /> Family fit</p>
              <span className={`num rounded-full px-2.5 py-0.5 text-sm font-semibold ${fam.score >= 80 ? "bg-cubbon-50 text-cubbon" : fam.score >= 60 ? "bg-marigold-50 text-[#9a6a00]" : "bg-danger-50 text-danger"}`}>{fam.score}%</span>
            </div>
            <ul className="mt-3 space-y-2">
              {fam.perMember.map((m) => (
                <li key={m.name} className="flex items-start justify-between gap-3 text-sm">
                  <span>
                    <b className="font-semibold">{m.name}</b>
                    <span className="block text-xs text-muted">{m.notes.join(" · ")}</span>
                  </span>
                  <span className="num shrink-0 font-semibold">{m.score}%</span>
                </li>
              ))}
            </ul>
            {fam.blockers.map((b) => (
              <p key={b} className="mt-2 flex gap-1.5 text-xs text-danger"><AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {b}</p>
            ))}
            {fam.highlights.slice(0, 2).map((h) => (
              <p key={h} className="mt-1.5 flex gap-1.5 text-xs text-cubbon"><Check className="h-3.5 w-3.5 shrink-0" /> {h}</p>
            ))}
          </>
        ) : (
          <Link href="/dashboard/family" className="flex items-center justify-between text-sm font-medium text-ink-2 hover:text-ink">
            <span className="flex items-center gap-2"><Users className="h-4 w-4 text-terra" /> Moving with family? Add members for a family fit score</span>
            <span aria-hidden>→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
