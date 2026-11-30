import type { Metadata } from "next";
import { Ban, CalendarClock, EyeOff, ShieldCheck } from "lucide-react";
import { Faq } from "@/components/landing/interactive";
import { FadeUp, SectionIntro, SplitWords } from "@/components/landing/motion";
import { PricingExperience } from "@/components/pricing/pricing-experience";
import { ButtonLink } from "@/components/ui/button";
import { PRICING_FAQ } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Flat monthly plans from ₹0. No brokerage, no commission, no token money — for home seekers and owners in Bangalore. Pay for the platform, not the middleman.",
  openGraph: {
    title: "Pricing · Every Space",
    description: "Flat monthly plans from ₹0. No brokerage, no commission, no middlemen.",
  },
};

const TICKER = ["0% brokerage", "No commission", "₹0 token money", "No middlemen", "One flat price", "GST included", "Cancel any time"];

const PROMISES = [
  { icon: ShieldCheck, t: "Verified owners", b: "Every owner passes KYC and an ownership check before a listing goes live — on every plan." },
  { icon: Ban, t: "No token before a visit", b: "We never ask for money before you've seen the home. Not on chat, not on call." },
  { icon: EyeOff, t: "Your phone stays private", b: "Numbers are shared only when both sides say yes. No spam calls, ever." },
  { icon: CalendarClock, t: "Fresh, or hidden", b: "Listings the owner hasn't re-confirmed in 14 days disappear from search automatically." },
];

export default function PricingPage() {
  return (
    <main className="overflow-x-clip pt-16 md:pt-[72px]">
      {/* ───────── hero ───────── */}
      <section className="relative isolate overflow-hidden bg-sand">
        <div aria-hidden className="absolute -left-32 top-10 -z-10 h-[380px] w-[380px] rounded-full bg-terra/15 blur-[100px]" />
        <div aria-hidden className="absolute -right-24 top-24 -z-10 h-[340px] w-[340px] rounded-full bg-marigold/20 blur-[100px]" />
        <div className="container-x pb-16 pt-20 text-center md:pb-24 md:pt-28">
          <FadeUp>
            <p className="eyebrow">Pricing</p>
          </FadeUp>
          <SplitWords as="h1" inView={false} text="Pay for the *platform,* not the middleman." className="mx-auto mt-4 max-w-5xl text-[52px] md:text-[104px]" />
          <FadeUp delay={0.35}>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted md:text-xl">
              One flat monthly price. We never take brokerage, commission or a cut of your rent, deposit or sale. Start free — upgrade only when it earns its keep.
            </p>
          </FadeUp>
        </div>

        {/* ticker */}
        <div className="border-y border-ink/10 bg-ink py-3.5 text-white" aria-hidden>
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
            {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((t, i) => (
              <span key={i} className="flex items-center gap-10 text-[13px] font-semibold uppercase tracking-[0.18em]">
                {t}
                <span className="text-marigold">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <PricingExperience />

      {/* ───────── promises that never change ───────── */}
      <section className="bg-sand py-24 md:py-28">
        <div className="container-x">
          <SectionIntro eyebrow="On every plan" title="Some things *never* have a price." body="Upgrading unlocks more of the platform. It never unlocks more trust — that part is free, for everyone." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map(({ icon: Icon, t, b }, i) => (
              <FadeUp key={t} delay={i * 0.07}>
                <div className="h-full rounded-[20px] bg-white p-6 ring-1 ring-line transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]">
                  <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-terra-50 text-terra">
                    <Icon className="h-6 w-6" strokeWidth={1.8} />
                  </span>
                  <p className="mt-5 text-lg font-semibold">{t}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{b}</p>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="container-x grid gap-12 py-24 md:py-32 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionIntro eyebrow="Pricing FAQ" title="Fair questions, *straight* answers." body="Something we missed? Read how verification and visits work, or talk to us." />
        <Faq items={PRICING_FAQ} />
      </section>

      {/* ───────── closing ───────── */}
      <section className="container-x pb-24">
        <FadeUp>
          <div className="relative isolate overflow-hidden rounded-[32px] bg-night px-6 py-16 text-center text-white md:px-12 md:py-24">
            <div aria-hidden className="absolute left-1/2 top-0 -z-10 h-[360px] w-[620px] -translate-x-1/2 rounded-full bg-terra/40 blur-[120px]" />
            <h2 className="display mx-auto max-w-3xl text-[44px] md:text-[76px]">
              Your next home, <span className="italic text-marigold">without the middleman.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg text-white/65">Start on the free plan today. Upgrade the day it makes sense, cancel the day it doesn&apos;t.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/search?mode=rent" variant="light" size="lg">
                Find a home
              </ButtonLink>
              <ButtonLink href="/sell" variant="glass" size="lg">
                List a property
              </ButtonLink>
            </div>
          </div>
        </FadeUp>
      </section>
    </main>
  );
}
