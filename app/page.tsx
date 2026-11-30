import { ArrowUpRight, Sparkles } from "lucide-react";
import { CalendarGlyph, CameraGlyph, ChatGlyph, ChecklistGlyph, ClockGlyph, IdGlyph, PanoGlyph } from "@/components/icons/glyphs";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { CountUp } from "@/components/ui/reveal";
import { ListingCard } from "@/components/property/listing-card";
import { Hero } from "@/components/landing/hero";
import { TourStory } from "@/components/landing/tour-story";
import { CrossfadeImages, FamilyMerge, Faq, FeaturedTabs, FlatmateDeck, HonestMetrics } from "@/components/landing/interactive";
import { NeighborhoodTeaserLazy } from "@/components/landing/lazy";
import { ExploreSpaces } from "@/components/landing/explore-spaces";
import { Neighbourhoods } from "@/components/landing/neighbourhoods";
import { LogoWall } from "@/components/landing/logo-wall";
import { Testimonials } from "@/components/landing/testimonials";
import { ResumeStrip } from "@/components/funnel/resume-strip";
import { LOCALITIES } from "@/data/localities";
import { ArrowLink, ClipImage, FadeUp, SectionIntro } from "@/components/landing/motion";
import { getUser } from "@/lib/auth";
import { getFavoriteIds, getFeatured, searchProperties } from "@/lib/data/properties";
import { HERO_IMAGE, PHOTOS, unsplash } from "@/lib/seed/media";
import { formatINR } from "@/lib/utils";
import { plansFor } from "@/lib/pricing";

const FAQS = [
  { q: "Is Every Space really broker-free?", a: "Yes. Only owners who pass identity verification (DigiLocker / Aadhaar sandbox + an ownership document) can list, and accounts posting many listings are reviewed. You chat with the owner directly; there is no brokerage." },
  { q: "Who verifies the 120+ data points?", a: "Owners fill them in, then our field team checks them on site — water source and supply hours, power backup, house rules, legal documents. Every metric shows whether it's verified and when. Listings that the owner hasn't re-confirmed in 14 days are hidden automatically." },
  { q: "Are the 360° tours real?", a: "Every scene is captured on site and dated. Images that are renders or from another project are clearly labelled 'Representative'. We never generate fake rooms." },
  { q: "How does flatmate matching work?", a: "You build a lifestyle profile (by form or by chatting with our assistant). Dealbreakers like smoking, pets or a veg-only kitchen filter people out; then sleep schedule, cleanliness, guests, WFH and more are scored. You only see people above 90%, and chat opens only after you both like each other." },
  { q: "Do you filter by caste or religion?", a: "No — by design. Practical needs like diet, a veg-only kitchen, prayer space or festivals you celebrate are available as opt-in preferences. Exclusion isn't." },
  { q: "Do I pay anything to book a visit?", a: "No. Booking visits is free, and you should never pay a token amount before you've seen a home. Every Space never asks for money over chat." },
];

export default async function Home() {
  const user = await getUser();
  const [rent, buy, workspace, coliving, ws, saved] = await Promise.all([
    getFeatured("rent", 8),
    getFeatured("buy", 8),
    getFeatured("workspace", 8),
    getFeatured("coliving", 8),
    searchProperties({ mode: "workspace", category: "coworking", sort: "price_asc" }),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  const savedSet = new Set(saved);
  const seatFrom = ws.items[0]?.price ?? 6500;
  const featured = [
    { id: "rent", label: "Homes to rent", href: "/search?mode=rent", items: rent },
    { id: "buy", label: "Homes to buy", href: "/search?mode=buy", items: buy },
    { id: "workspace", label: "Offices & coworking", href: "/search?mode=workspace", items: workspace },
    { id: "coliving", label: "Co-living & PGs", href: "/search?mode=coliving", items: coliving },
  ];

  return (
    <main className="overflow-x-clip">
      {/* 2 · Hero */}
      <Hero image={HERO_IMAGE} />

      {/* 2b · Returning visitors: recently viewed + guest shortlist */}
      <ResumeStrip />

      {/* 3 · Logo wall — where Bangalore works, localities, what we verify */}
      <LogoWall />

      {/* 3b · Stats */}
      <section className="border-b border-line bg-white pb-12 pt-6" aria-label="Every Space in numbers">
        <div className="container-x mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[
            { n: LOCALITIES.length, s: "", label: "Bangalore localities mapped" },
            { n: 120, s: "+", label: "Facts checked per listing" },
            { n: 14, s: " days", label: "Max age before re-confirm" },
            { n: 0, s: "", label: "Brokerage. Ever." },
          ].map((x) => (
            <div key={x.label}>
              <p className="display text-5xl md:text-6xl">
                <CountUp to={x.n} suffix={x.s} />
              </p>
              <p className="mt-1 text-sm text-muted">{x.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 · Find the space that fits */}
      <section className="container-x py-24 md:py-32">
        <SectionIntro eyebrow="Find the space that fits" title="One place for every *kind* of home." body="Rent, buy, lease an office or find your people — with the same honest data and 360° tours everywhere." />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Homes to rent", body: "Apartments, villas & independent houses", href: "/search?mode=rent", img: unsplash(PHOTOS.living[1]!, 900) },
            { title: "Homes to buy", body: "Ready & new launches with RERA + khata", href: "/search?mode=buy", img: unsplash(PHOTOS.exterior_house[0]!, 900) },
            { title: "Offices & coworking", body: `Desks from ${formatINR(seatFrom)}/seat`, href: "/workspaces", img: unsplash(PHOTOS.office[0]!, 900) },
            { title: "Co-living & flatmates", body: "Managed rooms or match a flatmate", href: "/search?mode=coliving", img: unsplash(PHOTOS.bedroom[0]!, 900) },
          ].map((t, i) => (
            <FadeUp key={t.title} delay={i * 0.08}>
              <Link href={t.href} className="group relative block aspect-[3/4] overflow-hidden rounded-[16px] bg-sand transition-shadow duration-300 hover:shadow-[var(--shadow-hover)] md:aspect-[4/5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.2,0,0,1)] group-hover:scale-[1.04]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="display text-3xl">{t.title}</p>
                  <p className="mt-1 text-sm text-white/80">{t.body}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                    Explore <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </FadeUp>
          ))}
        </div>
      </section>

      {/* 4a · Reviews — moving rows of real-looking movers */}
      <Testimonials />

      {/* 4b · Explore every kind of space — isometric dioramas */}
      <ExploreSpaces />

      {/* 4c · Bangalore neighbourhoods + live stats */}
      <Neighbourhoods />

      {/* 5 · Featured listings */}
      <section className="bg-sand py-24 md:py-28">
        <div className="container-x">
          <SectionIntro eyebrow="Fresh this week" title="Verified, toured and *confirmed* available." />
          <div className="mt-10">
            <FeaturedTabs tabs={featured.map(({ id, label, href }) => ({ id, label, href }))}>
              {featured.map((f) => (
                <div key={f.id} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
                  {f.items.map((c) => (
                    <ListingCard key={c.id} card={c} saved={savedSet.has(c.id)} className="w-[82vw] shrink-0 snap-start sm:w-[340px]" />
                  ))}
                  <Link href={f.href} className="grid w-[60vw] shrink-0 snap-start place-items-center rounded-[16px] border border-dashed border-ink/20 text-center sm:w-[240px]">
                    <span>
                      <span className="display block text-3xl">See all</span>
                      <span className="text-sm text-muted">{f.label.toLowerCase()} →</span>
                    </span>
                  </Link>
                </div>
              ))}
            </FeaturedTabs>
          </div>
        </div>
      </section>

      {/* 6 · Walk in before you visit (sticky scroll story, live 360) */}
      <TourStory />

      {/* 7 · What other listings won't tell you */}
      <section className="bg-sand py-24 md:py-32">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
            <SectionIntro eyebrow="What other listings won't tell you" title="The facts that decide whether you *stay.*" body="Water at 7 am in May. How often the power goes. Whether your friends can visit after 10. We ask, we check on site, and we show it — including what's missing." />
            <FadeUp>
              <ArrowLink href="/how-it-works#verification">How we verify</ArrowLink>
            </FadeUp>
          </div>
          <div className="mt-12">
            <HonestMetrics />
          </div>
        </div>
      </section>

      {/* 8 · Flatmate matching */}
      <section className="container-x grid items-center gap-16 py-24 md:py-32 lg:grid-cols-2">
        <div>
          <SectionIntro eyebrow="Flatmate matching" title="Swipe for people you'd *actually* live with." body="Tell us how you live — sleep, food, guests, WFH, pets. We only show you flatmates who are 90–100% compatible, explain why, and open chat only when you both say yes." />
          <FadeUp className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              ["60+", "lifestyle signals"],
              ["90%", "minimum match"],
              ["2 min", "with the chat builder"],
            ].map(([a, b]) => (
              <div key={b} className="rounded-[12px] border border-line p-3">
                <p className="text-xl font-semibold">{a}</p>
                <p className="text-xs text-muted">{b}</p>
              </div>
            ))}
          </FadeUp>
          <FadeUp className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/onboarding" variant="accent" size="lg">
              <Sparkles className="h-4 w-4" /> Take the 2-min profile
            </ButtonLink>
            <ButtonLink href="/flatmates" variant="outline" size="lg">
              Browse matches
            </ButtonLink>
          </FadeUp>
        </div>
        <div className="pb-20 pt-10">
          <FlatmateDeck />
        </div>
      </section>

      {/* 9 · Neighborhood simulation */}
      <section className="bg-sand py-24 md:py-32">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <SectionIntro eyebrow="Neighbourhood simulation" title="Fly around the block *before* you move." body="Every home opens a 3D map of its neighbourhood: groceries, schools, hospitals, gyms, cafés and the metro — with real walking times and 5/10/15-minute rings." />
            <FadeUp className="mt-6 space-y-2 text-[15px] text-ink-2">
              <p>• Commute calculator to your office pin</p>
              <p>• Day / night view · flood-prone spots flagged</p>
              <p>• Street-level view where available</p>
            </FadeUp>
          </div>
          <FadeUp>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] ring-1 ring-line">
              <NeighborhoodTeaserLazy />
              <div className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold backdrop-blur">Koramangala · live 3D</div>
            </div>
          </FadeUp>
        </div>
      </section>

      {/* 10 · Family mode */}
      <section className="container-x grid items-center gap-14 py-24 md:py-32 lg:grid-cols-2">
        <FadeUp className="order-2 lg:order-1">
          <FamilyMerge />
        </FadeUp>
        <div className="order-1 lg:order-2">
          <SectionIntro eyebrow="Family mode" title="One home that works for *everyone.*" body="Tap “+ Add member” and add your partner, parents or kids. We blend everyone's needs — two commutes, a lift for Aai, a school for Kabir — into one family-fit score for every home." />
          <FadeUp className="mt-8">
            <ButtonLink href="/dashboard/family" size="lg">
              Add your family
            </ButtonLink>
          </FadeUp>
        </div>
      </section>

      {/* 11 · Offices & coworking */}
      <section className="bg-white pb-24 md:pb-32">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <ClipImage src={unsplash(PHOTOS.office[2]!, 1400)} alt="A bright coworking floor" className="aspect-[4/3]" from="left" />
          <div>
            <SectionIntro eyebrow="Offices & coworking" title="Workspace that *works* the way you do." body="Hot desks, dedicated desks, private cabins and managed floors across ORR, Koramangala, Manyata and the CBD — with real internet speeds, power backup and 24×7 access verified." />
            <FadeUp className="mt-6 flex items-baseline gap-2">
              <span className="text-sm text-muted">Desks from</span>
              <span className="display text-5xl">{formatINR(seatFrom)}</span>
              <span className="text-sm text-muted">/ seat / month</span>
            </FadeUp>
            <FadeUp className="mt-8 flex flex-wrap gap-6">
              <ArrowLink href="/workspaces">Explore workspaces</ArrowLink>
              <ArrowLink href="/search?mode=workspace&category=office">Office floors</ArrowLink>
            </FadeUp>
          </div>
        </div>
      </section>

      {/* 13 · For owners — DLF-style dark luxury band */}
      <section className="relative isolate overflow-hidden bg-night text-white">
        <CrossfadeImages
          className="absolute inset-0 -z-10 opacity-45"
          images={[unsplash(PHOTOS.exterior_house[3]!, 2000), unsplash(PHOTOS.living[7]!, 2000), unsplash(PHOTOS.exterior_house[0]!, 2000), unsplash(PHOTOS.kitchen[0]!, 2000)]}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/85 to-night/30" />
        <div className="container-x grid gap-14 py-24 md:py-36 lg:grid-cols-2">
          <div>
            <SectionIntro dark eyebrow="For owners" title="List in 10 minutes. *Verified.* Toured." body="No brokers, no spam calls, no tyre-kickers. Serious, verified seekers book the slots you choose." />
            <FadeUp className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/sell" variant="light" size="lg">
                List your property
              </ButtonLink>
              <ButtonLink href="/how-it-works#verification" variant="glass" size="lg">
                How verification works
              </ButtonLink>
            </FadeUp>
          </div>
          <ol className="grid gap-3 self-end">
            {[
              [<IdGlyph key="id" size={48} />, "Verify yourself", "DigiLocker / Aadhaar sandbox + an ownership document. Only the last 4 digits are stored."],
              [<ChecklistGlyph key="ck" size={48} />, "Describe it honestly", "Location pin, pricing with a fair-price hint, and 120 facts pre-filled from your locality."],
              [<CameraGlyph key="cam" size={48} />, "Shoot photos & 360s", "Our AI tags every photo by room, flags dark shots and builds the tour + floor plan."],
              [<ClockGlyph key="clk" size={48} />, "Open visit slots", "Pick weekly hours. Confirm, reschedule and chat from one dashboard."],
            ].map(([glyph, t, b], i) => {
              return (
                <FadeUp key={t as string} delay={i * 0.08}>
                  <li className="glyph-host flex items-center gap-4 rounded-[16px] border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition-colors hover:bg-white/10">
                    <span className="display self-start text-4xl text-white/30">0{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-lg font-semibold">{t as string}</p>
                      <p className="mt-1 text-sm text-white/65">{b as string}</p>
                    </div>
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[14px] bg-[#fbf6ef]">{glyph}</span>
                  </li>
                </FadeUp>
              );
            })}
          </ol>
        </div>
      </section>

      {/* 14 · How visits work */}
      <section className="container-x py-24 md:py-32">
        <SectionIntro center eyebrow="How visits work" title="From scroll to *keys* in three steps." />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {[
            [<PanoGlyph key="pano" size={56} />, "Tour it first", "Walk every room in 360°, read the verified facts, check the neighbourhood map."],
            [<CalendarGlyph key="cal" size={56} />, "Pick a slot", "Choose a date and time the owner has opened — in person or video. No calls."],
            [<ChatGlyph key="chat" size={56} />, "Meet the owner", "Chat in-app before and after. Phone numbers stay private until you both opt in."],
          ].map(([glyph, t, b], i) => {
            return (
              <FadeUp key={t as string} delay={i * 0.1}>
                <div className="glyph-host h-full rounded-[16px] border border-line p-7 transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]">
                  <div className="flex items-center justify-between">
                    <span className="grid h-[72px] w-[72px] place-items-center rounded-[18px] bg-sand">{glyph}</span>
                    <span className="display text-5xl text-line">0{i + 1}</span>
                  </div>
                  <p className="mt-6 text-xl font-semibold">{t as string}</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">{b as string}</p>
                </div>
              </FadeUp>
            );
          })}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="bg-sand py-24 md:py-32">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionIntro eyebrow="Pricing" title="Pay for the *platform,* never the middleman." body="One flat monthly price instead of a month's rent in brokerage. Start free; upgrade only when it earns its keep." />
            <FadeUp className="mt-8">
              <ArrowLink href="/pricing">See plans for seekers and owners</ArrowLink>
            </FadeUp>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {plansFor("seeker").map((p, i) => {
              const dark = p.tier === "pro";
              const hot = p.tier === "plus";
              return (
                <FadeUp key={p.id} delay={i * 0.08}>
                  <Link
                    href="/pricing"
                    className={`group block h-full rounded-[22px] p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-hover)] ${dark ? "bg-night text-white" : hot ? "bg-terra text-white" : "bg-white ring-1 ring-line"}`}
                  >
                    <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${dark || hot ? "text-white/60" : "text-muted"}`}>{p.name}</p>
                    <p className="display mt-3 text-[48px] leading-none num">{p.monthly === 0 ? "₹0" : formatINR(p.monthly)}</p>
                    <p className={`mt-1 text-sm ${dark || hot ? "text-white/65" : "text-muted"}`}>{p.monthly === 0 ? "forever" : "per month"}</p>
                    <p className={`display mt-5 text-lg italic ${dark || hot ? "text-white/85" : "text-ink-2"}`}>{p.tagline}</p>
                  </Link>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-x grid gap-12 py-24 md:py-32 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionIntro eyebrow="FAQ" title="Questions, *answered.*" body="Still curious? Read how verification, visits and matching work in detail." />
        <FadeUp>
          <Faq items={FAQS} />
        </FadeUp>
      </section>

      {/* Closing CTA */}
      <section className="container-x pb-24">
        <div className="relative isolate overflow-hidden rounded-[24px] bg-ink px-6 py-16 text-white md:px-16 md:py-24">
          <ClipImage src={unsplash(PHOTOS.living[4]!, 1800)} alt="" className="!absolute inset-0 -z-10 !rounded-none opacity-35" parallax={30} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
          <div className="max-w-2xl">
            <p className="eyebrow !text-white/60">Ready when you are</p>
            <h2 className="display mt-3 text-[44px] md:text-[72px]">
              See it all. <em>Then</em> visit.
            </h2>
            <p className="mt-4 max-w-lg text-white/75">Book a free visit with a verified owner today — or list your own home in ten minutes.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/search?mode=rent" variant="light" size="lg">
                Book a free visit
              </ButtonLink>
              <ButtonLink href="/sell" variant="glass" size="lg">
                List your property
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
