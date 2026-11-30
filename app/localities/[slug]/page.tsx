import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Waves } from "lucide-react";
import { AqiGlyph, AreaGlyph, MetroGlyph, PowerGlyph, RupeeGlyph, WaterGlyph } from "@/components/icons/glyphs";
import Link from "next/link";
import { ListingCard } from "@/components/property/listing-card";
import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/primitives";
import { FloodBadge } from "@/components/landing/locality-grid";
import { ArrowLink, FadeUp, SplitWords } from "@/components/landing/motion";
import { LOCALITIES } from "@/data/localities";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getFavoriteIds, searchProperties } from "@/lib/data/properties";
import { ensureInventory } from "@/lib/data/inventory";
import type { PoiCategory } from "@/lib/types";
import { cn, distanceKm, formatINR, walkMinutes } from "@/lib/utils";

const CAT_LABEL: Record<PoiCategory, string> = {
  grocery: "Groceries", school: "Schools", hospital: "Hospitals", metro: "Metro", gym: "Gyms", cafe: "Cafés", park: "Parks", atm: "ATMs", pharmacy: "Pharmacies", restaurant: "Restaurants",
};

export async function generateMetadata(props: PageProps<"/localities/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const l = LOCALITIES.find((x) => x.slug === slug);
  if (!l) return { title: "Locality not found" };
  return { title: `${l.name}, Bangalore — rent, prices & neighbourhood`, description: l.blurb };
}

export default async function LocalityPage(props: PageProps<"/localities/[slug]">) {
  const { slug } = await props.params;
  const loc = LOCALITIES.find((x) => x.slug === slug);
  if (!loc) notFound();

  // Every locality has homes to rent and to buy, whatever the base seed happened to place there.
  for (const mode of ["rent", "buy", "coliving"]) await ensureInventory({ mode, loc: slug }, mode === "rent" ? 4 : 3);
  const user = await getUser();
  const [listings, pois, saved] = await Promise.all([
    searchProperties({ loc: slug, sort: "popular" }),
    db.select("pois", { eq: { locality_id: loc.id } }),
    user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]),
  ]);
  const savedSet = new Set(saved);
  const byCat = new Map<PoiCategory, { name: string; km: number }[]>();
  for (const p of pois) {
    const arr = byCat.get(p.category) ?? [];
    arr.push({ name: p.name, km: distanceKm(loc, p) });
    byCat.set(p.category, arr);
  }
  for (const arr of byCat.values()) arr.sort((a, b) => a.km - b.km);
  const nearby = LOCALITIES.filter((l) => l.id !== loc.id)
    .map((l) => ({ l, d: distanceKm(l, loc) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6);

  const stats = [
    { glyph: <RupeeGlyph size={44} />, label: "Avg 2 BHK rent", value: `${formatINR(loc.avg_rent_2bhk)}/mo` },
    { glyph: <AreaGlyph size={44} />, label: "Avg price", value: `₹${loc.avg_price_sqft.toLocaleString("en-IN")}/sq ft` },
    { glyph: <MetroGlyph size={44} line={loc.metro_station ? loc.metro_line : null} />, label: "Nearest metro", value: loc.metro_station ? `${loc.metro_station} · ${loc.metro_km} km` : `${loc.metro_km} km away` },
    { glyph: <AqiGlyph size={44} aqi={loc.aqi} />, label: "Avg AQI", value: String(loc.aqi) },
    { glyph: <WaterGlyph size={44} level={loc.water_score / 10} />, label: "Water reliability", value: `${loc.water_score}/10` },
    { glyph: <PowerGlyph size={44} cells={Math.round((loc.power_score / 10) * 4)} />, label: "Power reliability", value: `${loc.power_score}/10` },
  ];

  return (
    <main className="overflow-x-clip pt-16 md:pt-[72px]">
      <section className="relative isolate overflow-hidden bg-night text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={loc.image_url.replace("w=1200", "w=2000")} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/50 to-night/20" />
        <div className="container-x py-20 md:py-28">
          <nav className="text-sm text-white/60">
            <Link href="/localities" className="hover:text-white">
              Localities
            </Link>{" "}
            / {loc.zone === "ORR" ? "ORR & South-East" : `${loc.zone} Bangalore`}
          </nav>
          <SplitWords as="h1" inView={false} text={loc.name} className="mt-4 text-[56px] md:text-[96px]" />
          <p className="mt-4 max-w-2xl text-lg text-white/80">{loc.blurb}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <FloodBadge risk={loc.flood_risk} />
            {loc.metro_line && <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{loc.metro_line} Line</span>}
            <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">{listings.total} live listings</span>
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <div className="container-x grid grid-cols-2 gap-6 py-10 md:grid-cols-3 lg:grid-cols-6">
          {stats.map((s, i) => (
            <FadeUp key={s.label} delay={i * 0.05} className="glyph-host">
              {s.glyph}
              <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted">{s.label}</p>
              <p className="mt-1 text-xl font-semibold num">{s.value}</p>
            </FadeUp>
          ))}
        </div>
      </section>

      <section className="container-x grid gap-12 py-16 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex items-end justify-between gap-4">
            <h2 className="display text-4xl md:text-5xl">
              Homes &amp; spaces in <em>{loc.name}</em>
            </h2>
            {listings.total > 0 && <ArrowLink href={`/search?loc=${loc.slug}`}>See on map</ArrowLink>}
          </div>
          {listings.items.length ? (
            <div className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2">
              {listings.items.slice(0, 8).map((c) => (
                <ListingCard key={c.id} card={c} saved={savedSet.has(c.id)} />
              ))}
            </div>
          ) : (
            <div className="mt-8">
              <Empty title="No live listings here yet" body="New homes are verified every week. Save a search and we'll tell you first." action={<ButtonLink href="/search">Browse all of Bangalore</ButtonLink>} />
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-[16px] border border-line p-5">
            <p className="flex items-center gap-2 font-semibold">
              <Waves className="h-4 w-4 text-sky" /> Around {loc.name}
            </p>
            <ul className="mt-4 space-y-4">
              {[...byCat.entries()].map(([cat, items]) => (
                <li key={cat}>
                  <p className="flex items-center justify-between text-sm font-semibold">
                    {CAT_LABEL[cat]} <span className="text-xs font-normal text-muted">{items.length}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {items[0]!.name} · {walkMinutes(items[0]!.km)} min walk
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div className={cn("rounded-[16px] p-5", loc.flood_risk === "high" ? "bg-danger-50" : loc.flood_risk === "medium" ? "bg-marigold-50" : "bg-cubbon-50")}>
            <p className="font-semibold">Monsoon check</p>
            <p className="mt-1 text-sm text-ink-2">
              {loc.flood_risk === "high"
                ? "Parts of this area have flooded in recent monsoons. Every listing here shows its own waterlogging history — check it before you sign."
                : loc.flood_risk === "medium"
                  ? "Some low-lying pockets see waterlogging in heavy rain. Look at each listing's waterlogging history."
                  : "Low flood risk based on recent monsoon records."}
            </p>
          </div>
          <div className="rounded-[16px] border border-line p-5">
            <p className="font-semibold">Nearby localities</p>
            <ul className="mt-3 divide-y divide-line">
              {nearby.map(({ l, d }) => (
                <li key={l.id}>
                  <Link href={`/localities/${l.slug}`} className="group flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium group-hover:underline">{l.name}</span>
                    <span className="text-muted num">
                      {d.toFixed(1)} km · {formatINR(l.avg_rent_2bhk, { compact: true })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </section>

      <section className="container-x pb-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[24px] bg-ink p-8 text-white md:flex-row md:items-center md:p-12">
          <p className="display text-4xl md:text-5xl">
            Own a home in <em>{loc.name}?</em>
          </p>
          <ButtonLink href="/sell" variant="light" size="lg">
            List it — zero brokerage
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
