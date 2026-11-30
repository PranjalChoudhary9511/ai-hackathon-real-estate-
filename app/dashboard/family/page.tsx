import { Accessibility, Baby, BedDouble, Dumbbell, HeartPulse, Leaf, MapPin, PawPrint, Users, VolumeX, Wallet } from "lucide-react";
import type { Metadata } from "next";
import { FamilyMembers } from "@/components/people/family-client";
import { ListingCard } from "@/components/property/listing-card";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { familyRecommendations, listFamily } from "@/lib/data/people";
import { getFavoriteIds } from "@/lib/data/properties";
import { formatINR } from "@/lib/utils";

export const metadata: Metadata = { title: "Family" };

export default async function FamilyPage() {
  const user = await requireUser("/dashboard/family");
  const members = await listFamily(user.id);
  const [{ recs, agg }, saved] = await Promise.all([members.length ? familyRecommendations(user, 6) : Promise.resolve({ recs: [], agg: null }), getFavoriteIds(user.id)]);
  const savedSet = new Set(saved);

  const needs = agg
    ? [
        { on: true, icon: BedDouble, label: `${agg.minBedrooms}+ bedrooms` },
        { on: agg.budget > 0, icon: Wallet, label: `Up to ${formatINR(agg.budget)}/mo combined` },
        { on: agg.needsLift, icon: Accessibility, label: "Lift or ground floor" },
        { on: agg.schools, icon: Baby, label: "School within 2 km" },
        { on: agg.hospital, icon: HeartPulse, label: "Hospital within 3 km" },
        { on: agg.vegKitchen, icon: Leaf, label: "Veg kitchen" },
        { on: agg.pets, icon: PawPrint, label: "Pet-friendly" },
        { on: agg.quiet, icon: VolumeX, label: "Quiet home" },
        { on: agg.gym, icon: Dumbbell, label: "Gym" },
      ].filter((n) => n.on)
    : [];

  return (
    <div className="space-y-12">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="display text-3xl md:text-4xl">Your family</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">Add the people you&apos;ll live with. We merge everyone&apos;s needs — commutes, bedrooms, accessibility, schools, food — and score every home for the whole family.</p>
          </div>
        </div>
        <div className="mt-6">
          <FamilyMembers members={members} />
        </div>
      </section>

      {agg && (
        <section className="rounded-[20px] border border-line bg-white p-6">
          <p className="eyebrow">Merged needs</p>
          <h3 className="mt-1 text-xl font-semibold">What your family needs, together</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {needs.map((n) => (
              <span key={n.label} className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1.5 text-sm text-ink-2">
                <n.icon className="h-4 w-4 text-terra" /> {n.label}
              </span>
            ))}
          </div>
          {agg.destinations.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
              {agg.destinations.map((d) => (
                <span key={d.who + d.label} className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> <b className="font-semibold text-ink">{d.who}</b> → {d.label}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Family recommendations</p>
            <h2 className="display mt-1 text-3xl md:text-4xl">Homes that work for everyone</h2>
          </div>
          {members.length > 0 && <ButtonLink href="/search?mode=rent" variant="outline" size="sm">Browse all homes</ButtonLink>}
        </div>
        <div className="mt-6">
          {!members.length ? (
            <Empty icon={<Users className="h-8 w-8" />} title="Add a family member to get family recommendations" body="Tell us where everyone commutes and what they need — we'll find homes that balance it all." />
          ) : recs.length === 0 ? (
            <Empty title="No homes fit everyone yet" body="Try relaxing a need or adding budget share." />
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {recs.map(({ card, fit }) => (
                <div key={card.id} className="relative">
                  <ListingCard card={card} saved={savedSet.has(card.id)} />
                  <div className="mt-3 rounded-[12px] border border-line bg-white p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Family fit</p>
                      <span className={`num rounded-full px-2.5 py-0.5 text-sm font-semibold ${fit.score >= 80 ? "bg-cubbon-50 text-cubbon" : fit.score >= 60 ? "bg-marigold-50 text-[#9a6a00]" : "bg-danger-50 text-danger"}`}>{fit.score}%</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {fit.perMember.map((m) => (
                        <span key={m.name} title={m.notes.join(" · ")} className="rounded-full bg-sand px-2.5 py-1 text-xs text-ink-2">
                          {m.name} <b className="num font-semibold">{m.score}%</b>
                          {m.notes[0] && m.notes[0] !== "No commute set" ? ` · ${m.notes[0].split(" (")[0]}` : ""}
                        </span>
                      ))}
                    </div>
                    {fit.blockers.length > 0 && <p className="mt-2 text-xs text-danger">⚠ {fit.blockers[0]}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
