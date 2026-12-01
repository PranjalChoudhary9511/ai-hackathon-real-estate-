import type { Metadata } from "next";
import { BadgeCheck, ChevronRight, Eye, FileCheck2, Home, Rotate3d, ShieldCheck, Star, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { FitPanel } from "@/components/people/fit-panel";
import { Gallery } from "@/components/property/gallery";
import { NeighborhoodSimLazy } from "@/components/property/lazy";
import { ListingCard } from "@/components/property/listing-card";
import { MessageOwner } from "@/components/property/message-owner";
import { MetricsMatrix } from "@/components/property/metrics-matrix";
import { SectionNav } from "@/components/property/section-nav";
import { TourSection } from "@/components/property/tour-section";
import { VisitBooker } from "@/components/property/visit-booker";
import { CompareButton } from "@/components/property/compare-button";
import { DemandPulse } from "@/components/funnel/demand-pulse";
import { MobileCta } from "@/components/funnel/mobile-cta";
import { RecordView } from "@/components/funnel/record-view";
import { Avatar, Badge } from "@/components/ui/primitives";
import { AgeGlyph, AreaGlyph, BathGlyph, BedGlyph, CalendarGlyph, ChairGlyph, CompassGlyph, FloodGlyph, FloorGlyph, MetroGlyph, PowerGlyph, SofaGlyph, TONE_LABEL, WaterGlyph, type Tone } from "@/components/icons/glyphs";
import { getUser } from "@/lib/auth";
import { getDemandSignals, getFavoriteIds, getPropertyDetail, recordView } from "@/lib/data/properties";
import { takenSlots } from "@/lib/data/visits";
import { formatMetric, METRIC_BY_KEY } from "@/lib/metrics/definitions";
import { CATEGORY_LABEL, cn, daysAgo, INTENT_LABEL, isCommercial, priceLabel } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/property/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const d = await getPropertyDetail(slug);
  if (!d) return { title: "Listing not found" };
  return {
    title: `${d.property.title}, ${d.locality.name}`,
    description: `${priceLabel(d.property)} · ${d.property.area_sqft} sq ft in ${d.locality.name}, Bangalore. 360° tour, verified water & power data, zero brokerage.`,
    openGraph: { images: [d.property.cover_url] },
  };
}

export default async function PropertyPage(props: PageProps<"/property/[slug]">) {
  const { slug } = await props.params;
  const [d, user] = await Promise.all([getPropertyDetail(slug), getUser()]);
  if (!d) notFound();
  const { property: p, locality, metrics, owner } = d;
  const isOwner = user?.id === p.owner_id;
  const isAdmin = !!user?.roles.includes("admin");
  if (p.status !== "live" && !isOwner && !isAdmin && p.status !== "rented" && p.status !== "sold") notFound();
  if (p.status === "live" && !isOwner) after(() => recordView(p.id));

  const [taken, saved, demand] = await Promise.all([takenSlots(p.id), user ? getFavoriteIds(user.id) : Promise.resolve([] as string[]), getDemandSignals(p.id)]);
  const showFunnel = p.status === "live" && !isOwner;
  const commercial = isCommercial(p.category);
  const confirmed = daysAgo(p.last_confirmed_at);
  const m = (k: string) => metrics[k]?.value;
  const rating = d.reviews.length ? d.reviews.reduce((s, r) => s + r.rating, 0) / d.reviews.length : null;

  const availableNow = new Date(p.available_from) <= new Date();
  const facts = [
    commercial ? { glyph: <ChairGlyph />, label: "Seats", v: p.seats ? `${p.seats}` : "—" } : { glyph: <BedGlyph />, label: "Bedrooms", v: p.bhk ? `${p.bhk} BHK` : "Studio" },
    { glyph: <BathGlyph />, label: "Bathrooms", v: `${p.bathrooms}` },
    { glyph: <AreaGlyph />, label: "Area", v: `${p.area_sqft.toLocaleString("en-IN")} sq ft` },
    { glyph: <FloorGlyph floor={p.floor} total={p.total_floors} />, label: "Floor", v: p.total_floors > 1 ? `${p.floor === 0 ? "Ground" : p.floor} of ${p.total_floors}` : "Independent" },
    { glyph: <SofaGlyph level={p.furnishing} />, label: "Furnishing", v: p.furnishing === "semi" ? "Semi-furnished" : p.furnishing[0]!.toUpperCase() + p.furnishing.slice(1) },
    { glyph: <CompassGlyph facing={p.facing} />, label: "Facing", v: p.facing },
    { glyph: <AgeGlyph years={p.age_years} />, label: "Age", v: p.age_years ? `${p.age_years} yrs` : "New" },
    { glyph: <CalendarGlyph date={availableNow ? new Date() : new Date(p.available_from)} now={availableNow} />, label: "Available", v: availableNow ? "Now" : new Date(p.available_from).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) },
  ];

  const waterHours = Number(m("water_supply_hours") ?? 0);
  const honest: { glyph: React.ReactNode; label: string; v: string; sub: string; tone: Tone }[] = [
    { glyph: <WaterGlyph level={m("water_24x7") ? 1 : waterHours / 24} />, label: "Water", v: `${formatMetric(METRIC_BY_KEY.water_source!, m("water_source"))}`, sub: `${m("water_supply_hours") ?? "?"} hrs/day${Number(m("tanker_cost_month")) > 0 ? ` · tanker ~₹${Number(m("tanker_cost_month")).toLocaleString("en-IN")}/mo` : ""}`, tone: m("water_24x7") ? "good" : "warn" },
    { glyph: <PowerGlyph backup={String(m("power_backup") ?? "")} />, label: "Power", v: String(m("power_backup") ?? "—"), sub: `${m("power_cuts_month") ?? "?"} BESCOM cuts / month`, tone: m("power_backup") === "Full DG backup" ? "good" : m("power_backup") === "None" ? "bad" : "warn" },
    { glyph: <MetroGlyph line={locality.metro_station ? locality.metro_line : null} />, label: "Metro", v: locality.metro_station ? `${locality.metro_station}` : "No metro nearby", sub: locality.metro_station ? `${m("metro_walk_min")} min walk · ${locality.metro_line} line` : "Bus & cab dependent", tone: locality.metro_km <= 1.5 ? "good" : "warn" },
    { glyph: <FloodGlyph risk={locality.flood_risk} />, label: "Flood risk", v: `${locality.flood_risk[0]!.toUpperCase()}${locality.flood_risk.slice(1)}`, sub: m("waterlogging_history") ? "Waterlogging seen in last 3 yrs" : "No waterlogging in last 3 yrs", tone: locality.flood_risk === "low" ? "good" : locality.flood_risk === "high" ? "bad" : "warn" },
  ];
  const rules = !commercial && p.intent !== "sale"
    ? [
        ["Bachelors", m("bachelors_allowed")],
        ["Non-veg", m("nonveg_allowed")],
        ["Pets", m("pets_allowed")],
        ["Couples", m("couples_allowed")],
        ["Visitors", m("visitors_allowed")],
        ["Curfew", m("gate_curfew")],
      ]
    : [];

  const sections = [
    { id: "overview", label: "Overview" },
    { id: "tour", label: "360° tour & plan" },
    { id: "details", label: `All ${Object.keys(metrics).length} details` },
    { id: "neighborhood", label: "Neighbourhood" },
    ...(p.intent === "sale" ? [{ id: "legal", label: "Legal" }] : []),
    ...(d.updates.length ? [{ id: "progress", label: "Construction" }] : []),
    { id: "reviews", label: "Reviews" },
  ];

  return (
    <main className="pb-24 pt-16 md:pt-[72px]">
      {p.status !== "live" && (
        <div className={cn("border-b px-4 py-3 text-center text-sm font-medium", p.status === "rejected" ? "border-danger/20 bg-danger-50 text-danger" : "border-marigold/30 bg-marigold-50 text-[#7a5300]")}>
          {p.status === "draft" && "Preview · this listing is a draft and only visible to you."}
          {p.status === "pending_review" && "Preview · submitted for verification. It goes live once our team approves it."}
          {p.status === "rejected" && `Not approved: ${p.reject_reason ?? "see seller dashboard"}`}
          {(p.status === "rented" || p.status === "sold") && `This property has been ${p.status}. Explore similar homes below.`}
          {p.status === "archived" && "Archived listing."}
          {isOwner && <Link href={`/sell/new/${p.id}/1`} className="ml-2 underline">Edit listing</Link>}
        </div>
      )}

      <div className="container-x pt-6">
        <nav className="flex items-center gap-1 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink"><Home className="h-4 w-4" /></Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href={`/search?zone=${locality.zone}`} className="hover:text-ink">{locality.zone === "ORR" ? "ORR & South-East" : `${locality.zone} Bangalore`}</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href={`/localities/${locality.slug}`} className="hover:text-ink">{locality.name}</Link>
        </nav>

        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="ink">{INTENT_LABEL[p.intent]}</Badge>
              <Badge>{CATEGORY_LABEL[p.category]}</Badge>
              {p.verified_at && <Badge tone="green"><BadgeCheck className="h-3.5 w-3.5" /> Verified {new Date(p.verified_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</Badge>}
              {d.scenes.length > 0 && <Badge tone="terra"><Rotate3d className="h-3.5 w-3.5" /> {d.scenes.length}-room 360° tour</Badge>}
              {p.is_new_project && <Badge tone="amber">New launch</Badge>}
            </div>
            <h1 className="display max-w-3xl text-4xl md:text-6xl">{p.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted">
              <span>{p.address}</span>
              {rating && <span className="flex items-center gap-1 text-ink"><Star className="h-4 w-4 fill-marigold text-marigold" /> {rating.toFixed(1)} · {d.reviews.length} review{d.reviews.length === 1 ? "" : "s"}</span>}
              <span className="flex items-center gap-1"><Eye className="h-4 w-4" /> {p.view_count.toLocaleString("en-IN")} views</span>
              {confirmed !== null && <span className={confirmed <= 3 ? "text-cubbon" : ""}>● Owner confirmed available {confirmed === 0 ? "today" : `${confirmed}d ago`}</span>}
            </p>
          </div>
          <div className="flex gap-2">
            <CompareButton item={{ id: p.id, slug: p.slug, title: p.title, photo: d.media[0]?.url ?? p.cover_url, price: p.price, intent: p.intent, category: p.category }} />
          </div>
        </div>

        <div className="mt-6">
          <Gallery media={d.media} title={p.title} />
        </div>
      </div>

      <div className="container-x mt-8">
        <SectionNav sections={sections} />
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-16">
            {/* Overview */}
            <section id="overview" className="scroll-mt-40">
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] border border-line bg-line sm:grid-cols-4">
                {facts.map((f) => (
                  <div key={f.label} className="glyph-host group bg-white p-4 transition-colors duration-300 hover:bg-[#fffaf4]">
                    {f.glyph}
                    <p className="mt-2 text-xs text-muted">{f.label}</p>
                    <p className="font-semibold">{f.v}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {honest.map((h) => (
                  <div key={h.label} className="glyph-host flex gap-4 rounded-[16px] border border-line bg-white p-4 transition-[box-shadow,border-color] duration-300 hover:border-ink/15 hover:shadow-[var(--shadow-hover)]">
                    <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[14px] bg-sand">
                      {h.glyph}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{h.label}</p>
                        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", h.tone === "good" ? "bg-cubbon-50 text-cubbon" : h.tone === "bad" ? "bg-danger-50 text-danger" : "bg-marigold-50 text-[#8a5d00]")}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", h.tone === "good" ? "bg-cubbon" : h.tone === "bad" ? "bg-danger" : "bg-marigold")} />
                          {TONE_LABEL[h.tone]}
                        </span>
                      </div>
                      <p className="font-semibold">{h.v}</p>
                      <p className="text-sm text-muted">{h.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
              {rules.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {rules.map(([k, v]) => {
                    const ok = v === true || v === "Anytime" || v === "None";
                    const no = v === false || v === "Not allowed";
                    return (
                      <span key={String(k)} className={cn("rounded-full px-3 py-1.5 text-[13px] font-medium", ok ? "bg-cubbon-50 text-cubbon" : no ? "bg-danger-50 text-danger" : "bg-sand text-ink-2")}>
                        {String(k)}: {v === true ? "Yes" : v === false ? "No" : String(v ?? "—")}
                      </span>
                    );
                  })}
                </div>
              )}
              <div className="mt-8 max-w-3xl">
                <h2 className="text-2xl font-semibold">About this {commercial ? "space" : "home"}</h2>
                <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{p.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {p.highlights.map((h) => <Badge key={h} tone="neutral">{h}</Badge>)}
                </div>
              </div>
            </section>

            {/* Tour */}
            <section id="tour" className="scroll-mt-40">
              <p className="eyebrow">Walk in before you visit</p>
              <h2 className="display mt-2 text-4xl">Every room, in 360°.</h2>
              <p className="mb-6 mt-2 max-w-2xl text-muted">Captured on site and dated. Tap a room on the floor plan to walk straight into it.</p>
              <TourSection scenes={d.scenes} plan={d.plan} />
            </section>

            {/* Details */}
            <section id="details" className="scroll-mt-40">
              <p className="eyebrow">What other listings won&apos;t tell you</p>
              <h2 className="display mt-2 mb-6 text-4xl">The full picture, verified.</h2>
              <MetricsMatrix category={p.category} metrics={metrics} />
            </section>

            {/* Neighborhood */}
            <section id="neighborhood" className="scroll-mt-40">
              <p className="eyebrow">Neighbourhood · 360° street view</p>
              <h2 className="display mt-2 text-4xl">Life around {locality.name}.</h2>
              <p className="mb-6 mt-2 max-w-2xl text-muted">{locality.blurb} Stand on the real street outside your building: look 360° around, see the road, the shopfronts and their boards, and walk down the street.</p>
              <NeighborhoodSimLazy lat={p.lat} lng={p.lng} title={p.title} pois={d.pois} />
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Avg 2BHK rent", `₹${(locality.avg_rent_2bhk / 1000).toFixed(0)}k`],
                  ["Avg price / sq ft", `₹${locality.avg_price_sqft.toLocaleString("en-IN")}`],
                  ["AQI (avg)", `${locality.aqi}`],
                  ["Water · Power score", `${locality.water_score}/10 · ${locality.power_score}/10`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-[12px] bg-sand p-3">
                    <p className="text-xs text-muted">{k}</p>
                    <p className="font-semibold num">{v}</p>
                  </div>
                ))}
              </div>
            </section>

            {p.intent === "sale" && (
              <section id="legal" className="scroll-mt-40">
                <p className="eyebrow">Legal & documents</p>
                <h2 className="display mt-2 mb-6 text-4xl">Paperwork, up front.</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["K-RERA registration", p.rera_id ?? "Not applicable", !!p.rera_id],
                    ["Khata", m("khata") ?? "—", p.khata === "A" || p.khata === "e-khata"],
                    ["Occupancy certificate", m("oc_received") ? "Received" : "Pending", !!m("oc_received")],
                    ["Completion certificate", m("cc_received") ? "Received" : "Pending", !!m("cc_received")],
                    ["Encumbrance (13 yrs)", m("encumbrance_free") ? "Clear" : "Check with seller", !!m("encumbrance_free")],
                    ["Bank loans", String(m("bank_approved") ?? "—"), !!m("bank_approved")],
                  ].map(([k, v, ok]) => (
                    <div key={String(k)} className="flex items-start gap-3 rounded-[12px] border border-line p-4">
                      {ok ? <FileCheck2 className="mt-0.5 h-5 w-5 text-cubbon" /> : <AlertTriangle className="mt-0.5 h-5 w-5 text-marigold" />}
                      <div className="min-w-0">
                        <p className="text-sm text-muted">{String(k)}</p>
                        <p className="break-words font-semibold">{String(v)}</p>
                      </div>
                    </div>
                  ))}
                </div>
                {p.khata === "B" && <p className="mt-3 text-sm text-[#9a6a00]">B-khata properties may face loan and resale restrictions. Ask the seller about A-khata conversion status.</p>}
              </section>
            )}

            {d.updates.length > 0 && (
              <section id="progress" className="scroll-mt-40">
                <p className="eyebrow">Construction progress</p>
                <h2 className="display mt-2 mb-6 text-4xl">Dated, on-site updates.</h2>
                <ol className="relative space-y-6 border-l-2 border-line pl-6">
                  {d.updates.map((u) => (
                    <li key={u.id} className="relative">
                      <span className="absolute -left-[33px] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-white bg-terra" />
                      <p className="text-xs text-muted">{new Date(u.date).toLocaleDateString("en-IN", { month: "long", year: "numeric" })} · {u.progress}% complete</p>
                      <p className="font-semibold">{u.title}</p>
                      <p className="text-sm text-muted">{u.body}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section id="reviews" className="scroll-mt-40">
              <h2 className="text-2xl font-semibold">{rating ? <>★ {rating.toFixed(1)} · {d.reviews.length} reviews from past visitors</> : "Reviews"}</h2>
              {d.reviews.length ? (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  {d.reviews.map((r) => (
                    <figure key={r.id} className="rounded-[16px] border border-line p-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.author_name} size={36} />
                        <div>
                          <p className="text-sm font-semibold">{r.author_name}</p>
                          <p className="text-xs text-muted">{new Date(r.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p>
                        </div>
                        <span className="ml-auto text-sm">{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></span>
                      </div>
                      <blockquote className="mt-3 text-[15px] text-ink-2">{r.body}</blockquote>
                    </figure>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-muted">No reviews yet — reviews come only from people who visited through Every Space.</p>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-[140px] lg:max-h-[calc(100vh-156px)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
            <VisitBooker
              property={p}
              slots={d.slots}
              taken={taken}
              localityAvg={p.intent === "sale" ? locality.avg_price_sqft : commercial ? 0 : locality.avg_rent_2bhk}
              isOwner={isOwner}
              onMessage={!isOwner && owner ? <MessageOwner propertyId={p.id} /> : undefined}
              insight={showFunnel ? <DemandPulse property={p} {...demand} /> : undefined}
            />
            {owner && (
              <div className="flex items-center gap-3 rounded-[16px] border border-line bg-white p-4">
                <Avatar src={owner.avatar_url} name={owner.full_name} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{owner.full_name}</p>
                  {(owner.company || owner.website) && (
                    <p className="truncate text-xs text-ink-2">
                      {owner.company}
                      {owner.company && owner.website && " · "}
                      {owner.website && <a href={owner.website} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-ink">{owner.website.replace(/^https?:\/\//, "")}</a>}
                    </p>
                  )}
                  <p className="flex items-center gap-1 text-xs text-muted">
                    {owner.kyc_status === "verified" ? <><ShieldCheck className="h-3.5 w-3.5 text-cubbon" /> Verified owner</> : "Verification pending"} · replies {owner.response_rate}% of the time
                  </p>
                </div>
              </div>
            )}
            <FitPanel propertyId={p.id} />
            <p className="px-1 text-xs leading-relaxed text-muted">
              Never pay a token or booking amount before visiting. Every Space never asks for money over chat. Your phone number stays hidden until you choose to share it.
            </p>
          </aside>
        </div>

        {d.nearby.length > 0 && (
          <section className="mt-20">
            <div className="mb-6 flex items-end justify-between">
              <h2 className="display text-4xl">Explore nearby</h2>
              <Link href={`/search?loc=${locality.slug}`} className="text-sm font-semibold hover:underline">See all in {locality.name} →</Link>
            </div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {d.nearby.slice(0, 6).map((c) => <ListingCard key={c.id} card={c} saved={saved.includes(c.id)} />)}
            </div>
          </section>
        )}
      </div>
      {showFunnel && (
        <>
          <RecordView item={{ id: p.id, slug: p.slug, title: p.title, photo: p.cover_url, price: p.price, intent: p.intent, category: p.category, bhk: p.bhk, locality: { slug: locality.slug, name: locality.name } }} />
          <MobileCta price={priceLabel(p)} note={p.intent === "sale" ? "Free visit · zero brokerage" : `Free visit · ₹0 brokerage · ${locality.name}`} />
        </>
      )}
    </main>
  );
}
