import type { Metadata } from "next";
import { BadgeCheck, CalendarCheck2, CalendarClock, Clock3, EyeOff, FileCheck2, Fingerprint, HeartHandshake, MessageCircle, PhoneOff, Scale, ShieldCheck, Sparkles, UserCheck, Users, Wallet } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Faq } from "@/components/landing/interactive";
import { FadeUp, SectionIntro, SplitWords } from "@/components/landing/motion";
import { METRIC_DEFINITIONS, METRIC_GROUPS } from "@/lib/metrics/definitions";

export const metadata: Metadata = {
  title: "How Basera works",
  description: "How we verify owners and 120+ facts per home, how visit booking works, how flatmate compatibility is computed, and the trust rules we never bend.",
};

type Step = [typeof Fingerprint, string, string];

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {steps.map(([Icon, t, b], i) => (
        <FadeUp key={t} delay={i * 0.07}>
          <li className="h-full rounded-[16px] border border-line bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-terra-50">
                <Icon className="h-5 w-5 text-terra" />
              </span>
              <span className="display text-4xl text-line">0{i + 1}</span>
            </div>
            <p className="mt-5 text-lg font-semibold">{t}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{b}</p>
          </li>
        </FadeUp>
      ))}
    </ol>
  );
}

export default function HowItWorksPage() {
  const counts = METRIC_GROUPS.map((g) => ({ g, n: METRIC_DEFINITIONS.filter((m) => m.group === g).length }));
  return (
    <main className="overflow-x-clip pt-16 md:pt-[72px]">
      <section className="bg-sand">
        <div className="container-x py-20 md:py-28">
          <p className="eyebrow">How Basera works</p>
          <SplitWords as="h1" inView={false} text="Built on *trust*, not on brokers." className="mt-3 max-w-4xl text-[52px] md:text-[96px]" />
          <p className="mt-5 max-w-2xl text-lg text-muted">Verified owners, verified facts, honest tours and visits you book yourself. Here&apos;s exactly how each part works.</p>
          <nav className="mt-8 flex flex-wrap gap-2 text-sm font-semibold">
            {[
              ["#verification", "Verification"],
              ["#visits", "Visits"],
              ["#trust", "Trust & safety"],
              ["#flatmates", "Flatmate matching"],
              ["#faq", "FAQ"],
            ].map(([h, l]) => (
              <a key={h} href={h} className="rounded-full border border-ink/15 bg-white px-4 py-2 hover:border-ink">
                {l}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section id="verification" className="container-x scroll-mt-24 py-24">
        <SectionIntro eyebrow="Verification" title="Every owner. Every *fact.*" body="Listings go live only after the owner is verified and our team has reviewed the details. Then they stay fresh — or they disappear." />
        <div className="mt-12">
          <Steps
            steps={[
              [Fingerprint, "Owner KYC", "DigiLocker consent (sandbox in this demo) or Aadhaar OTP, plus PAN format checks. We keep only the last 4 Aadhaar digits and a reference ID."],
              [FileCheck2, "Proof of ownership", "An e-Khata, sale deed or BESCOM bill whose name must match the KYC name. Mismatches go to manual review."],
              [BadgeCheck, "120+ facts checked", "Water source and hours, power cuts and backup, house rules, legal documents — reviewed by our verification desk and ticked one by one."],
              [Clock3, "Freshness", "Owners re-confirm availability; anything not confirmed in 14 days is hidden from search automatically."],
            ]}
          />
        </div>
        <FadeUp className="mt-12 rounded-[16px] bg-sand p-6 md:p-8">
          <p className="font-semibold">What we check, by group</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {counts.map((c) => (
              <span key={c.g} className="rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-line">
                {c.g} <span className="font-semibold num">{c.n}</span>
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">{METRIC_DEFINITIONS.length} data points in total. Anything missing is shown as “Not shared” — never hidden.</p>
        </FadeUp>
      </section>

      <section id="visits" className="scroll-mt-24 bg-sand py-24">
        <div className="container-x">
          <SectionIntro eyebrow="Visits" title="Book a visit like you'd book a *table.*" body="Owners publish weekly visiting hours. You pick a slot. Nobody plays phone tag." />
          <div className="mt-12">
            <Steps
              steps={[
                [CalendarClock, "Owner opens slots", "Weekly visiting hours, set once in the seller dashboard."],
                [CalendarCheck2, "You pick a time", "Seven days of date chips, morning/afternoon/evening slots, in person or video."],
                [UserCheck, "Owner confirms", "Or proposes a new time — you accept with one tap. Our field team can join."],
                [MessageCircle, "Chat & visit", "Add to your calendar, chat in-app, and leave a review after the visit."],
              ]}
            />
          </div>
        </div>
      </section>

      <section id="trust" className="container-x scroll-mt-24 py-24">
        <SectionIntro eyebrow="Trust & safety" title="Rules we *never* bend." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [Wallet, "No token payments", "Never pay before you've visited. Basera never asks for money over chat — report anyone who does."],
            [PhoneOff, "Your number stays private", "Chats happen in-app. Phone numbers are shared only when both sides opt in."],
            [EyeOff, "Honest images", "Every photo and 360° scene is dated; renders are labelled 'Representative'."],
            [HeartHandshake, "Women-only matching", "Women can choose to see and be seen only by other women in flatmate matching."],
            [Scale, "No caste or religion filters", "By design. Diet, a veg-only kitchen, prayer space and festivals are opt-in lifestyle preferences — exclusion isn't a feature."],
            [ShieldCheck, "Deposit transparency", "Deposit months are on every rental card, alongside the Karnataka Rent Act's 3-month cap."],
          ].map(([Icon, t, b], i) => {
            const I = Icon as typeof Wallet;
            return (
              <FadeUp key={t as string} delay={i * 0.05}>
                <div className="h-full rounded-[16px] border border-line p-6">
                  <I className="h-6 w-6 text-terra" />
                  <p className="mt-4 text-lg font-semibold">{t as string}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{b as string}</p>
                </div>
              </FadeUp>
            );
          })}
        </div>
      </section>

      <section id="flatmates" className="scroll-mt-24 bg-night py-24 text-white">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <SectionIntro dark eyebrow="Flatmate matching" title="How the *percentage* is made." body="No black box. Every match shows the reasons behind its score." />
          <ol className="space-y-4">
            {[
              [Sparkles, "Build your profile", "By form or by chatting with our assistant: sleep, cleanliness, guests, noise, WFH, diet, cooking, pets, languages, hobbies, budget, localities and move-in date."],
              [ShieldCheck, "Dealbreakers filter first", "Smoking, pets, a veg-only kitchen, flatmate gender, budget overlap and move-in window. Anyone who fails a dealbreaker is never shown."],
              [Users, "Weighted similarity", "Soft traits are compared and weighted by what you said matters most, producing a 0–100 score plus the top reasons."],
              [HeartHandshake, "90%+ by default", "The deck starts at 90%. A mutual like creates a match — only then does chat open."],
            ].map(([Icon, t, b], i) => {
              const I = Icon as typeof Sparkles;
              return (
                <FadeUp key={t as string} delay={i * 0.06}>
                  <li className="flex gap-4 rounded-[16px] border border-white/10 bg-white/5 p-5">
                    <I className="mt-0.5 h-5 w-5 shrink-0 text-terra" />
                    <div>
                      <p className="font-semibold">{t as string}</p>
                      <p className="mt-1 text-sm text-white/65">{b as string}</p>
                    </div>
                  </li>
                </FadeUp>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="faq" className="container-x grid scroll-mt-24 gap-12 py-24 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionIntro eyebrow="FAQ" title="Still *wondering?*" />
        <Faq
          items={[
            { q: "Is the Aadhaar verification real?", a: "In this hackathon build it's a clearly-labelled sandbox (checksum + OTP simulation). The production path is DigiLocker consent via a licensed provider; we never store the full number." },
            { q: "What if a fact turns out to be wrong?", a: "Report it from the listing. Our desk re-checks, corrects the record, and repeated inaccuracies remove the owner's verified badge." },
            { q: "How is family fit calculated?", a: "Each member's must-haves (a lift, a school nearby, a veg kitchen) are combined; soft preferences are averaged; commute cost is the sum of every member's distance to their own destination." },
            { q: "Can businesses list offices?", a: "Yes — offices, coworking and retail use the same verification, with workspace-specific facts like seats, meeting rooms, redundant internet and 24×7 access." },
          ]}
        />
      </section>

      <section className="container-x pb-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-sand p-8 md:flex-row md:items-center md:p-12">
          <p className="display text-4xl md:text-5xl">
            Ready to <em>look around?</em>
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/search?mode=rent" size="lg">
              Browse homes
            </ButtonLink>
            <ButtonLink href="/sell" variant="outline" size="lg">
              List a property
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
