import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  CalendarGlyph,
  CampusGlyph,
  ChecklistGlyph,
  IdGlyph,
  LineDot,
  MatesGlyph,
  MetroGlyph,
  NoCallGlyph,
  PanoGlyph,
  PowerGlyph,
  RupeeGlyph,
  WaterGlyph,
} from "@/components/icons/glyphs";
import { LOCALITIES, POPULAR_LOCALITY_SLUGS } from "@/data/localities";
import { FadeUp } from "@/components/landing/motion";
import { cn } from "@/lib/utils";

/** Major work hubs, each linked to the mapped locality that sits next to it. */
const TECH_PARKS: { name: string; near: string; slug: string }[] = [
  { name: "Manyata Tech Park", near: "Hebbal · Thanisandra", slug: "manyata-tech-park" },
  { name: "Embassy TechVillage", near: "Bellandur · ORR", slug: "bellandur" },
  { name: "Embassy GolfLinks", near: "Domlur · Old Airport Rd", slug: "hal-old-airport-road" },
  { name: "ITPL", near: "Whitefield · Hoodi", slug: "itpl" },
  { name: "Bagmane Tech Park", near: "CV Raman Nagar", slug: "cv-raman-nagar" },
  { name: "Electronic City", near: "Begur · Bommanahalli", slug: "electronic-city" },
];

/** What Every Space actually checks on every listing (mirrors the FAQ claims). */
const CHECKS: [React.ReactNode, string][] = [
  [<IdGlyph key="id" size={34} />, "Owners verified via DigiLocker"],
  [<ChecklistGlyph key="ck" size={34} />, "120+ facts checked on site"],
  [<PanoGlyph key="pano" size={34} />, "360° tour of every room, dated"],
  [<MetroGlyph key="metro" size={34} line="Purple" />, "Metro walk-times on every listing"],
  [<WaterGlyph key="water" size={34} level={0.8} />, "Water supply hours, verified"],
  [<PowerGlyph key="power" size={34} cells={4} />, "Power backup & cut history"],
  [<RupeeGlyph key="rupee" size={34} />, "Deposit months shown upfront"],
  [<NoCallGlyph key="nocall" size={34} />, "0 brokers · 0 spam calls"],
  [<CalendarGlyph key="cal" size={34} />, "Visits booked in two taps"],
  [<MatesGlyph key="mates" size={34} />, "Flatmates matched at 90%+"],
];

const popular = new Set(POPULAR_LOCALITY_SLUGS);
const ORDERED_LOCALITIES = [
  ...POPULAR_LOCALITY_SLUGS.map((s) => LOCALITIES.find((l) => l.slug === s)).filter((l) => l !== undefined),
  ...LOCALITIES.filter((l) => !popular.has(l.slug)),
];

/**
 * Seamless CSS marquee: two identical copies, each with trailing padding equal
 * to the gap, so translating the track by -50% lands exactly on the seam.
 * Pauses on hover / keyboard focus; static + scrollable for reduced motion.
 */
function Marquee({
  children,
  duration,
  reverse = false,
  label,
}: {
  children: (copy: number) => React.ReactNode;
  duration: string;
  reverse?: boolean;
  label: string;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      className="group relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none]"
    >
      <div
        style={{ animationDuration: duration }}
        className={cn(
          "flex w-max animate-marquee py-2 group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none",
          reverse && "[animation-direction:reverse]",
        )}
      >
        {[0, 1].map((copy) => (
          <div
            key={copy}
            aria-hidden={copy === 1 || undefined}
            className={cn("flex shrink-0 items-center gap-10 pr-10 md:gap-14 md:pr-14", copy === 1 && "motion-reduce:hidden")}
          >
            {children(copy)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LogoWall() {
  return (
    <section aria-labelledby="logo-wall-title" className="overflow-hidden bg-white pb-6 pt-14 md:pt-20">
      <FadeUp className="container-x text-center">
        <h2 id="logo-wall-title" className="font-mono text-[12px] uppercase tracking-[0.22em] text-muted md:text-[13px]">
          Homes near where Bangalore works
        </h2>
        <p className="mt-2 font-serif text-lg italic text-ink-2 md:text-xl">
          {LOCALITIES.length} localities mapped · every listing checked on site
        </p>

        {/* Row 1 · the headline work hubs */}
        <ul className="mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3 xl:flex xl:justify-center xl:gap-x-12">
          {TECH_PARKS.map((p) => (
            <li key={p.name}>
              <Link
                href={`/localities/${p.slug}`}
                className="glyph-host group/park inline-flex flex-col items-center gap-1 rounded-md px-2 py-1 outline-none focus-visible:ring-2 focus-visible:ring-terra/40"
              >
                <span className="inline-flex items-center gap-2.5 text-center text-[15px] font-semibold leading-tight tracking-tight text-ink sm:text-[17px] transition-colors duration-300 md:text-[19px]">
                  <CampusGlyph size={22} className="hidden text-muted/60 sm:block" />
                  {p.name}
                  <ArrowUpRight className="-ml-1 hidden h-4 w-4 shrink-0 sm:block -translate-x-1 text-terra opacity-0 transition-all duration-300 group-hover/park:translate-x-0 group-hover/park:opacity-100" />
                </span>
                <span className="text-[12px] text-muted">{p.near}</span>
              </Link>
            </li>
          ))}
        </ul>
      </FadeUp>

      <div className="mt-12 space-y-3 md:mt-14">
        {/* Row 2 · localities, drifting left */}
        <Marquee duration="280s" label="Bangalore localities on Every Space">
          {(copy) =>
            ORDERED_LOCALITIES.map((l) => (
              <Link
                key={l.slug}
                href={`/localities/${l.slug}`}
                tabIndex={copy === 1 ? -1 : undefined}
                title={l.metro_station ? `${l.metro_line} Line · ${l.metro_station} metro` : "No metro yet"}
                className="glyph-host group/loc inline-flex items-center gap-2.5 whitespace-nowrap outline-none"
              >
                <LineDot line={l.metro_station ? l.metro_line : null} />
                <span className="display text-[26px] text-ink-2 decoration-terra/60 underline-offset-[6px] transition-colors group-hover/loc:text-ink group-hover/loc:underline group-focus-visible/loc:underline md:text-[30px]">
                  {l.name}
                </span>
              </Link>
            ))
          }
        </Marquee>

        {/* Row 3 · what we verify, drifting right */}
        <Marquee duration="75s" reverse label="What Every Space verifies">
          {() =>
            CHECKS.map(([glyph, label]) => (
              <span key={label} className="glyph-host inline-flex items-center gap-2.5 whitespace-nowrap text-[15px] font-medium text-ink-2">
                {glyph}
                {label}
              </span>
            ))
          }
        </Marquee>
      </div>
    </section>
  );
}
