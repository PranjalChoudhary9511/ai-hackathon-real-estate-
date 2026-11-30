import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { BoothGlyph, ChairGlyph, ClockGlyph, DoorGlyph, ExtinguisherGlyph, FloorGlyph, GeneratorGlyph, KaapiGlyph, LaptopGlyph, ParkingGlyph, PrinterGlyph, WifiGlyph } from "@/components/icons/glyphs";
import Link from "next/link";
import { ListingCard } from "@/components/property/listing-card";
import { ButtonLink } from "@/components/ui/button";
import { ArrowLink, ClipImage, FadeUp, SectionIntro, SplitWords } from "@/components/landing/motion";
import { CrossfadeImages, Faq } from "@/components/landing/interactive";
import { getUser } from "@/lib/auth";
import { getFavoriteIds, searchProperties } from "@/lib/data/properties";
import { PHOTOS, unsplash } from "@/lib/seed/media";
import { formatINR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Offices & coworking in Bangalore",
  description: "Hot desks, dedicated desks, private cabins and managed office floors across Bangalore — verified internet, power backup and 24×7 access.",
};

export default async function WorkspacesPage() {
  const user = await getUser();
  const [cowork, offices, saved] = await Promise.all([
    searchProperties({ mode: "workspace", category: "coworking", sort: "popular" }),
    searchProperties({ mode: "workspace", category: "office,retail", sort: "popular" }),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  const savedSet = new Set(saved);
  const seatFrom = Math.min(...cowork.items.map((c) => c.price), 99999);
  const officeFrom = offices.items.filter((o) => o.intent !== "sale").reduce((m, o) => Math.min(m, o.price), Number.MAX_SAFE_INTEGER);

  const solutions = [
    { glyph: <LaptopGlyph size={54} />, title: "Hot desk", body: "Any open seat, any day. Perfect for freelancers and hybrid teams.", price: `from ${formatINR(Math.round(seatFrom * 0.7))}/mo`, href: "/search?mode=workspace&category=coworking" },
    { glyph: <ChairGlyph size={54} />, title: "Dedicated desk", body: "Your own desk with lockable storage in a shared studio.", price: `from ${formatINR(seatFrom)}/mo`, href: "/search?mode=workspace&category=coworking" },
    { glyph: <DoorGlyph size={54} />, title: "Private cabin", body: "A lockable office for 2–20 people, furnished and ready.", price: `from ${formatINR(seatFrom * 4)}/mo`, href: "/search?mode=workspace&category=coworking&seats=50" },
    { glyph: <FloorGlyph size={54} floor={5} total={8} />, title: "Managed floor", body: "A whole floor with your branding, reception and boardroom.", price: officeFrom < Number.MAX_SAFE_INTEGER ? `from ${formatINR(officeFrom, { compact: true })}/mo` : "on request", href: "/search?mode=workspace&category=office" },
  ];

  return (
    <main className="overflow-x-clip">
      <section className="relative isolate flex min-h-[86vh] items-end overflow-hidden bg-night text-white">
        <CrossfadeImages className="absolute inset-0 -z-10" images={[unsplash(PHOTOS.office[0]!, 2200), unsplash(PHOTOS.office[4]!, 2200), unsplash(PHOTOS.office[5]!, 2200)]} interval={5000} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/90 via-ink/40 to-ink/60" />
        <div className="container-x w-full pb-16 pt-32 md:pb-24">
          <p className="eyebrow !text-white/70">Every Space Workspaces · Bangalore</p>
          <SplitWords as="h1" inView={false} delay={0.1} text="Work *wherever* you work best." className="mt-4 max-w-3xl text-[52px] leading-[0.98] md:text-[96px]" />
          <p className="mt-5 max-w-xl text-lg text-white/80">Coworking desks, private cabins and managed office floors across ORR, Koramangala, Manyata and the CBD — with internet speed, power backup and 24×7 access verified on site.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/search?mode=workspace" variant="light" size="lg">
              Find a workspace
            </ButtonLink>
            <ButtonLink href="/sell" variant="glass" size="lg">
              List your office
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="container-x py-24 md:py-28">
        <SectionIntro eyebrow="Solutions" title="Pick the *space*, not the paperwork." body="Month-to-month desks to multi-year floors. GST invoices, zero brokerage and a verified fact sheet for every option." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {solutions.map((s, i) => (
            <FadeUp key={s.title} delay={i * 0.07}>
              <Link href={s.href} className="glyph-host group flex h-full flex-col rounded-[16px] border border-line p-6 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]">
                <span className="grid h-[72px] w-[72px] place-items-center rounded-[18px] bg-sand">{s.glyph}</span>
                <p className="mt-6 text-xl font-semibold">{s.title}</p>
                <p className="mt-2 flex-1 text-[15px] text-muted">{s.body}</p>
                <p className="mt-6 text-sm font-semibold num">{s.price}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">
                  Explore <span className="transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </FadeUp>
          ))}
        </div>
      </section>

      <section className="bg-sand py-24 md:py-28">
        <div className="container-x">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <SectionIntro eyebrow="Coworking" title="Desks people *love* coming back to." />
            <ArrowLink href="/search?mode=workspace&category=coworking">All coworking ({cowork.total})</ArrowLink>
          </div>
          <div className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {cowork.items.slice(0, 8).map((c) => (
              <ListingCard key={c.id} card={c} saved={savedSet.has(c.id)} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid items-center gap-12 py-24 md:py-28 lg:grid-cols-2">
        <div>
          <SectionIntro eyebrow="Offices & retail" title="Your own floor, *plug-and-play.*" body="Managed floors and high-street retail with RERA/OC documents, sanctioned load and parking all on the fact sheet." />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {offices.items.slice(0, 2).map((c) => (
              <ListingCard key={c.id} card={c} saved={savedSet.has(c.id)} compact />
            ))}
          </div>
          <div className="mt-8">
            <ArrowLink href="/search?mode=workspace&category=office">All offices ({offices.total})</ArrowLink>
          </div>
        </div>
        <ClipImage src={unsplash(PHOTOS.office[3]!, 1400)} alt="Meeting room" className="aspect-[4/5]" from="right" />
      </section>

      <section className="bg-night py-24 text-white md:py-28">
        <div className="container-x">
          <SectionIntro dark eyebrow="Verified for every workspace" title="The things that make a *workday* work." />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              [<WifiGlyph key="g" size={50} />, "Redundant fibre", "Two ISPs, measured speed"],
              [<GeneratorGlyph key="g" size={50} />, "Full power backup", "DG coverage % listed"],
              [<ClockGlyph key="g" size={50} badge="24×7" />, "24×7 access", "Biometric entry"],
              [<BoothGlyph key="g" size={50} />, "Phone booths", "Count per floor"],
              [<KaapiGlyph key="g" size={50} />, "Pantry & coffee", "Unlimited filter kaapi"],
              [<PrinterGlyph key="g" size={50} />, "Printing & mail", "Reception handled"],
              [<ParkingGlyph key="g" size={50} />, "Parking", "Car & two-wheeler"],
              [<ExtinguisherGlyph key="g" size={50} />, "Fire NOC & OC", "Documents checked"],
            ].map(([glyph, t, b], i) => {
              return (
                <FadeUp key={t as string} delay={i * 0.04}>
                  <div className="glyph-host h-full rounded-[16px] border border-white/10 bg-white/5 p-5 transition-colors hover:bg-white/10">
                    <span className="grid h-16 w-16 place-items-center rounded-[14px] bg-[#fbf6ef]">{glyph}</span>
                    <p className="mt-4 font-semibold">{t as string}</p>
                    <p className="mt-1 text-sm text-white/60">{b as string}</p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-x grid gap-12 py-24 md:py-28 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionIntro eyebrow="FAQ" title="Workspace *questions.*" />
        <Faq
          items={[
            { q: "Is there a lock-in?", a: "Coworking desks are month-to-month unless the operator states otherwise. Office floors list their lock-in and notice period on the fact sheet." },
            { q: "Do I get a GST invoice?", a: "Every workspace marks whether it issues GST invoices, and most coworking operators do." },
            { q: "Can I tour before signing?", a: "Yes — tour in 360° online, then book an in-person or video visit from the listing. No calls needed." },
            { q: "Is there brokerage?", a: "No. You deal directly with the operator or owner." },
          ]}
        />
      </section>

      <section className="container-x pb-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-sand p-8 md:flex-row md:items-center md:p-12">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-cubbon">
              <BadgeCheck className="h-4 w-4" /> Verified workspaces only
            </p>
            <p className="display mt-2 text-4xl md:text-5xl">
              Find your next <em>desk.</em>
            </p>
          </div>
          <ButtonLink href="/search?mode=workspace" size="lg">
            Browse workspaces
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
