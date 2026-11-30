import { ArrowRight, IndianRupee } from "lucide-react";
import { CameraGlyph, ChatGlyph, ChecklistGlyph, ClockGlyph, DeedGlyph, IdGlyph, PanoGlyph, PhotoGlyph } from "@/components/icons/glyphs";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCards } from "@/lib/data/properties";
import { unsplash } from "@/lib/seed/media";
import { priceLabel } from "@/lib/utils";
import { SellFaq } from "@/components/seller/sell-faq";

export const metadata: Metadata = { title: "List your property — zero brokerage", description: "List a home, office or coworking space in Bangalore in 10 minutes. Verified owners, AI-tagged photos, 360° tours and visits booked for you." };

const STEPS = [
  { n: "01", title: "Verify", body: "Confirm you own it with a DigiLocker-style Aadhaar check and one ownership document. Takes two minutes.", glyph: <IdGlyph size={52} /> },
  { n: "02", title: "Describe", body: "Price, layout and 120+ honest data points — water, power, rules — prefilled from your locality.", glyph: <ChecklistGlyph size={52} /> },
  { n: "03", title: "Capture", body: "Upload phone photos and a 360° photo-sphere. Our AI tags every room and flags what's missing.", glyph: <CameraGlyph size={52} /> },
  { n: "04", title: "Go live", body: "Our verification desk reviews it, buyers book visits into your slots, and you chat directly — no brokers.", glyph: <DeedGlyph size={52} /> },
];

export default async function SellPage() {
  const user = await getUser();
  const cta = !user ? "/login?mode=signup&role=seller&next=/sell/verify" : user.kyc_status === "verified" || user.roles.includes("admin") ? "/sell/new" : "/sell/verify";
  const ctaLabel = !user ? "Start listing — it's free" : user.kyc_status === "verified" ? "Create a new listing" : "Verify & start listing";
  const example = (await db.select("properties", { eq: { status: "live", category: "apartment" }, order: { col: "view_count", asc: false }, limit: 1 }))[0];
  const [card] = example ? await toCards([example]) : [];

  return (
    <main>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-night text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={unsplash("1600585154340-be6161a56a0c", 2400)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-night/40 via-night/60 to-night" />
        <div className="container-x flex min-h-[88vh] flex-col justify-end pb-16 pt-32 md:pb-24">
          <p className="eyebrow !text-white/60">For owners · Bangalore</p>
          <h1 className="display mt-4 max-w-4xl text-[56px] md:text-[96px]">
            List in 10 minutes. <em className="text-terra">Verified.</em> Toured.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/75">Reach serious tenants and buyers without a single broker call. We verify you once, tag your photos with AI, build a 360° tour and book visits into the slots you choose.</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <ButtonLink href={cta} variant="accent" size="lg">
              {ctaLabel} <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            {user?.roles.includes("seller") && (
              <ButtonLink href="/seller" variant="glass" size="lg">
                Go to seller dashboard
              </ButtonLink>
            )}
          </div>
          <div className="mt-14 grid max-w-3xl grid-cols-2 gap-6 border-t border-white/15 pt-8 md:grid-cols-4">
            {[
              ["₹0", "brokerage, ever"],
              ["10 min", "to list"],
              ["14 days", "auto-hide if stale"],
              ["100%", "owners verified"],
            ].map(([a, b]) => (
              <div key={b}>
                <p className="text-3xl font-semibold num">{a}</p>
                <p className="text-sm text-white/55">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-24 md:py-32">
        <div className="container-x">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-3 max-w-2xl text-5xl md:text-6xl">Four steps. No middlemen.</h2>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.06}>
                <div className="glyph-host h-full rounded-[16px] border border-line p-6 transition hover:shadow-[var(--shadow-hover)]">
                  <div className="flex items-center justify-between">
                    <span className="display text-4xl text-terra">{s.n}</span>
                    <span className="grid h-[68px] w-[68px] place-items-center rounded-[16px] bg-sand">{s.glyph}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* What buyers see */}
      <section className="bg-sand py-24 md:py-32">
        <div className="container-x grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">What buyers see</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">
              A listing that <em>answers</em> before they ask.
            </h2>
            <ul className="mt-8 space-y-4">
              {[
                [<PanoGlyph key="g" size={40} />, "A 360° walk-through of every room, linked to an interactive floor plan"],
                [<PhotoGlyph key="g" size={40} />, "AI-organised gallery with capture dates — no stale or stock photos"],
                [<ChecklistGlyph key="g" size={40} />, "Your water, power and house-rule answers, stamped ‘Verified’ after our check"],
                [<ChatGlyph key="g" size={40} />, "In-app chat — your number stays private until you choose to share it"],
                [<ClockGlyph key="g" size={40} />, "Visit requests only in the slots you open"],
              ].map(([glyph, text]) => {
                return (
                  <li key={text as string} className="glyph-host flex items-center gap-4 text-[16px] text-ink-2">
                    {glyph} <span>{text as string}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          {card && (
            <Reveal>
              <Link href={`/property/${card.slug}`} className="group block overflow-hidden rounded-[20px] bg-white shadow-[var(--shadow-hover)]">
                <div className="relative aspect-[4/3] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={card.photos[0]} alt={card.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">Live example</span>
                  <span className="absolute bottom-4 left-4 rounded-full bg-ink/80 px-3 py-1 text-xs font-semibold text-white">{card.scenes} rooms in 360°</span>
                </div>
                <div className="p-6">
                  <p className="text-lg font-semibold">{card.title}</p>
                  <p className="text-sm text-muted">{card.locality.name}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-semibold num">{priceLabel(card)}</span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-terra">
                      Open listing <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* Pricing */}
      <section className="py-24 md:py-32">
        <div className="container-x">
          <div className="grid gap-10 rounded-[24px] bg-night p-10 text-white md:grid-cols-[1.2fr_1fr] md:p-16">
            <div>
              <p className="eyebrow !text-white/50">Pricing</p>
              <h2 className="display mt-3 text-6xl md:text-7xl">
                ₹0 <span className="text-white/50">— zero brokerage.</span>
              </h2>
              <p className="mt-5 max-w-md text-white/70">No listing fee, no commission, no “premium plan” that buys spam calls. We never take a token amount from tenants either.</p>
            </div>
            <ul className="space-y-3 self-center">
              {["Unlimited listings & photos", "AI photo tagging & 360° tour", "Verification by our field team", "Visit scheduling & reminders", "Direct chat with verified seekers"].map((t) => (
                <li key={t} className="flex items-center gap-3 text-white/85">
                  <IndianRupee className="h-4 w-4 text-terra" /> {t}
                </li>
              ))}
              <li className="pt-4">
                <ButtonLink href={cta} variant="light" size="lg">
                  {ctaLabel} <ArrowRight className="h-4 w-4" />
                </ButtonLink>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-28">
        <div className="container-x grid gap-12 md:grid-cols-[1fr_1.5fr]">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 className="display mt-3 text-5xl">Owner questions</h2>
          </div>
          <SellFaq />
        </div>
      </section>
    </main>
  );
}
