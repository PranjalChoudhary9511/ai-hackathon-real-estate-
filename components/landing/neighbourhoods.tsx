import Link from "next/link";
import { LOCALITIES } from "@/data/localities";
import { db } from "@/lib/db";
import { CountUp } from "@/components/ui/reveal";
import { FadeUp } from "./motion";

/** Landmark / street photography per area (Unsplash licence). */
const AREAS: { slug: string; label: string; photo: string }[] = [
  { slug: "koramangala", label: "Koramangala", photo: "1652035247233-b4b077703f47" },
  { slug: "indiranagar", label: "Indiranagar", photo: "1734120113764-900dd00f49d4" },
  { slug: "hsr-layout", label: "HSR Layout", photo: "1675840848076-22a0cb16c186" },
  { slug: "jp-nagar", label: "JP Nagar", photo: "1767141845867-08ea3b6b98fa" },
  { slug: "jayanagar", label: "Jayanagar", photo: "1708782356285-1ccbeae746c3" },
  { slug: "mg-road", label: "MG Road", photo: "1741769971460-aad286ffe96b" },
  { slug: "whitefield", label: "Whitefield", photo: "1782977697822-aa50585579a9" },
  { slug: "malleshwaram", label: "Malleshwaram", photo: "1752137857444-07e770e16fb3" },
  { slug: "vasanth-nagar", label: "Vasanth Nagar", photo: "1774934879484-542f4102743f" },
  { slug: "electronic-city", label: "Electronic City", photo: "1643467220785-49612855af5a" },
  { slug: "hebbal", label: "Hebbal", photo: "1695551407214-25a5dc6300b8" },
  { slug: "bellandur", label: "Bellandur", photo: "1713450106884-502021ee5e61" },
];

const img = (id: string) => `https://images.unsplash.com/photo-${id}?w=600&q=70&auto=format&fit=crop`;

export async function Neighbourhoods() {
  const [props, profiles] = await Promise.all([db.select("properties", { eq: { status: "live" } }), db.select("profiles", {})]);
  const byLoc = new Map<string, number>();
  for (const p of props) byLoc.set(p.locality_id, (byLoc.get(p.locality_id) ?? 0) + 1);
  const desks = props.filter((p) => p.category === "coworking" || p.category === "office").reduce((s, p) => s + (p.seats ?? 0), 0);
  const neighbourhoods = byLoc.size;
  const asOf = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

  const stats = [
    { n: props.length, label: "Verified listings" },
    { n: neighbourhoods, label: "Neighbourhoods" },
    { n: desks, label: "Desks" },
    { n: profiles.length, label: "Members", suffix: "+" },
  ];

  return (
    <section className="bg-white py-24 md:py-28" aria-labelledby="neighbourhoods">
      <div className="container-x">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <FadeUp>
            <h2 id="neighbourhoods" className="display max-w-4xl text-4xl md:text-[56px]">
              Choose from {props.length} spaces across {neighbourhoods} Bangalore <em>neighbourhoods</em>
            </h2>
          </FadeUp>
          <Link href="/localities" className="group inline-flex shrink-0 items-center gap-2 self-start border-b border-ink pb-1 text-sm font-semibold uppercase tracking-[0.08em] md:self-auto">
            All {LOCALITIES.length} localities <span className="transition-transform group-hover:translate-x-1">→</span>
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {AREAS.map((a, i) => {
            const loc = LOCALITIES.find((l) => l.slug === a.slug);
            const count = loc ? byLoc.get(loc.id) ?? 0 : 0;
            return (
              <FadeUp key={a.slug} delay={(i % 6) * 0.05}>
                <Link href={`/localities/${a.slug}`} className="group relative block aspect-[15/16] overflow-hidden rounded-[18px] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(a.photo)} alt={`${a.label}, Bangalore`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.2,0,0,1)] group-hover:scale-[1.08]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent transition-opacity duration-300 group-hover:from-ink/85" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-center text-white">
                    <p className="text-lg font-semibold tracking-[-0.01em] drop-shadow md:text-xl">{a.label}</p>
                    <p className="mx-auto mt-0 max-h-0 overflow-hidden text-xs text-white/85 opacity-0 transition-all duration-300 group-hover:mt-1 group-hover:max-h-10 group-hover:opacity-100">
                      {count} {count === 1 ? "listing" : "listings"} · 2BHK ~₹{loc ? Math.round(loc.avg_rent_2bhk / 1000) : "—"}k
                    </p>
                  </div>
                </Link>
              </FadeUp>
            );
          })}
        </div>

        <div className="mt-20 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <FadeUp key={s.label} delay={i * 0.06}>
              <div className="flex items-center justify-between gap-4 border border-line px-7 py-6 transition-colors duration-300 hover:border-ink/30">
                <p className="text-5xl font-semibold tracking-[-0.03em] num md:text-6xl">
                  <CountUp to={s.n} suffix={s.suffix ?? ""} />
                </p>
                <p className="text-right text-sm font-medium uppercase tracking-[0.08em] text-ink-2 md:text-base">{s.label}</p>
              </div>
            </FadeUp>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">*Live data from the Every Space database as of {asOf}. Desks count seats across coworking and managed offices.</p>
      </div>
    </section>
  );
}
