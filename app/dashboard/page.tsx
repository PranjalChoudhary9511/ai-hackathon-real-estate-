import type { Metadata } from "next";
import { ArrowRight, BellRing, CalendarCheck2, Check, Circle, Heart, MessageCircle, Plus, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { ListingCard } from "@/components/property/listing-card";
import { ButtonLink } from "@/components/ui/button";
import { Ring } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth";
import { db, one } from "@/lib/db";
import { getFavoriteIds, searchProperties } from "@/lib/data/properties";
import { nowMs } from "@/lib/utils";
import { visitsForSeeker } from "@/lib/data/visits";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const [profile, saved, visits, matches, convs, family, searches, swipes, likesIn] = await Promise.all([
    one("lifestyle_profiles", { user_id: user.id }),
    getFavoriteIds(user.id),
    visitsForSeeker(user.id),
    db.select("matches", {}).then((ms) => ms.filter((m) => m.user_a === user.id || m.user_b === user.id)),
    db.select("conversations", { contains: { participants: user.id } }),
    db.select("family_members", { eq: { owner_id: user.id } }),
    db.select("saved_searches", { eq: { user_id: user.id }, order: { col: "created_at", asc: false }, limit: 4 }),
    db.select("swipes", { eq: { swiper_id: user.id } }),
    db.select("swipes", { eq: { target_id: user.id } }),
  ]);
  // Real numbers only: people who liked you and whom you haven't answered yet.
  const answered = new Set(swipes.map((s) => s.target_id));
  const likedYou = likesIn.filter((s) => s.direction !== "pass" && !answered.has(s.swiper_id)).length;
  // Saved searches: live match counts, and what's new since they saved it (real listing dates only).
  const alerts = await Promise.all(
    searches.map(async (s) => {
      const { items } = await searchProperties(s.params);
      return { ...s, total: items.length, fresh: items.filter((i) => i.created_at > s.created_at).length, href: `/search?${new URLSearchParams(s.params).toString()}` };
    }),
  );
  const upcoming = visits.filter((v) => ["requested", "confirmed", "rescheduled"].includes(v.visit.status) && new Date(v.visit.starts_at).getTime() > nowMs());
  const next = upcoming[0];

  // Recommendations: budget + preferred localities from the lifestyle profile
  const recParams: Record<string, string> = { mode: "rent", sort: "recommended" };
  if (profile?.budget_max) recParams.max = String(Math.round(profile.budget_max * 2.2));
  if (profile?.preferred_localities?.length) recParams.loc = profile.preferred_localities.join(",");
  let recs = (await searchProperties(recParams)).items;
  if (recs.length < 3) recs = (await searchProperties({ mode: "rent", sort: "popular" })).items;
  recs = recs.slice(0, 6);

  const kpis = [
    { icon: Heart, label: "Saved homes", v: saved.length, href: "/dashboard/saved" },
    { icon: CalendarCheck2, label: "Upcoming visits", v: upcoming.length, href: "/dashboard/visits" },
    { icon: Users, label: "Flatmate matches", v: matches.length, href: "/flatmates/matches" },
    { icon: MessageCircle, label: "Conversations", v: convs.length, href: "/messages" },
  ];

  const steps = [
    { done: (profile?.completeness ?? 0) >= 70, label: "Finish your lifestyle profile", sub: `${profile?.completeness ?? 0}% done — unlocks 90%+ flatmate matches`, href: "/onboarding" },
    { done: saved.length > 0, label: "Save a home you like", sub: "Compare them side by side later", href: "/search?mode=rent" },
    { done: visits.length > 0, label: "Book a free visit", sub: "Pick a slot straight from the listing", href: "/search?mode=rent" },
    { done: swipes.length > 0, label: "Swipe on a few flatmates", sub: "Right swipe shows full details and contact", href: "/flatmates" },
  ];
  const doneCount = steps.filter((x) => x.done).length;

  return (
    <div className="space-y-10">
      {likedYou > 0 && (
        <Link href="/flatmates" className="group flex items-center justify-between gap-4 rounded-[16px] bg-terra p-5 text-white transition hover:brightness-105 md:p-6">
          <span className="flex items-center gap-4">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white/20"><Heart className="h-6 w-6 fill-white" /></span>
            <span>
              <span className="block text-xl font-semibold">{likedYou} {likedYou === 1 ? "person has" : "people have"} liked your profile</span>
              <span className="block text-sm text-white/85">Swipe right on them to match and open chat.</span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </Link>
      )}

      {doneCount < steps.length && (
        <section className="rounded-[16px] border border-line bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Get set up</p>
              <h2 className="text-xl font-semibold">{doneCount} of {steps.length} done</h2>
            </div>
            <div className="h-2 w-40 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-terra transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {steps.map((x) => (
              <li key={x.label}>
                <Link href={x.href} className="flex items-start gap-3 rounded-[12px] border border-line p-3.5 transition hover:border-ink/30">
                  {x.done ? <Check className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-cubbon p-1 text-white" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted" />}
                  <span>
                    <span className={x.done ? "block font-medium text-muted line-through" : "block font-medium"}>{x.label}</span>
                    <span className="block text-xs text-muted">{x.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="group rounded-[16px] border border-line bg-white p-5 transition hover:shadow-[var(--shadow-hover)]">
            <k.icon className="h-5 w-5 text-terra" />
            <p className="mt-3 text-4xl font-semibold num">{k.v}</p>
            <p className="flex items-center justify-between text-sm text-muted">{k.label} <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" /></p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[16px] border border-line bg-white p-6 lg:col-span-2">
          <p className="eyebrow">Next visit</p>
          {next ? (
            <div className="mt-3 flex gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={next.property.photo.replace("w=1600", "w=500")} alt="" className="h-28 w-36 rounded-[12px] object-cover" />
              <div>
                <Link href={`/property/${next.property.slug}`} className="text-lg font-semibold hover:underline">{next.property.title}</Link>
                <p className="text-sm text-muted">{next.property.locality}</p>
                <p className="mt-2 font-medium">{new Date(next.visit.starts_at).toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</p>
                <p className="text-sm text-muted">{next.visit.status === "confirmed" ? "Confirmed by owner" : next.visit.status === "rescheduled" ? "Owner proposed a new time" : "Waiting for owner to confirm"}</p>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="text-muted">No visits booked yet. Pick a slot from any listing — it takes two taps.</p>
              <ButtonLink href="/search?mode=rent" size="sm">Browse</ButtonLink>
            </div>
          )}
        </div>
        <div className="flex items-center gap-5 rounded-[16px] border border-line bg-white p-6">
          <Ring value={profile?.completeness ?? 0} size={84} stroke={7} />
          <div>
            <p className="font-semibold">Lifestyle profile</p>
            <p className="text-sm text-muted">{profile ? "Powers flatmate matches & your fit score on every home." : "Build it in 2 minutes by chatting with our concierge."}</p>
            <Link href="/onboarding" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-terra">{profile ? "Edit profile" : "Start now"} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-[16px] bg-night p-6 text-white md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <p className="flex items-center gap-2 text-sm text-white/60"><Sparkles className="h-4 w-4 text-terra" /> Family mode</p>
          <p className="display mt-1 text-3xl">{family.length ? `${family.length} family member${family.length > 1 ? "s" : ""} added` : "House-hunting together?"}</p>
          <p className="mt-1 text-white/70">Add parents, partner or kids — we merge everyone&apos;s needs into one family-fit score.</p>
        </div>
        <ButtonLink href="/dashboard/family" variant="light"><Plus className="h-4 w-4" /> Add member</ButtonLink>
      </div>

      {alerts.length > 0 && (
        <section>
          <p className="eyebrow">Your alerts</p>
          <h2 className="display mt-1 text-4xl">Saved searches</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {alerts.map((a) => (
              <Link key={a.id} href={a.href} className="group flex items-center gap-4 rounded-[14px] border border-line p-4 transition hover:border-ink/30">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-terra-50"><BellRing className="h-5 w-5 text-terra" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{a.name}</span>
                  <span className="block text-sm text-muted">
                    {a.total} home{a.total === 1 ? "" : "s"} match now{a.fresh > 0 && <span className="font-semibold text-terra"> · {a.fresh} new since you saved</span>}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="eyebrow">Picked for you</p>
            <h2 className="display mt-1 text-4xl">Homes that fit your profile</h2>
          </div>
          <Link href="/search?mode=rent" className="text-sm font-semibold hover:underline">See all →</Link>
        </div>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {recs.map((c) => <ListingCard key={c.id} card={c} saved={saved.includes(c.id)} />)}
        </div>
      </section>
    </div>
  );
}
