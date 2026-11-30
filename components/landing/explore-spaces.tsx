"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Scene3DKey as SceneKey } from "./iso3d/scenes";

const Stage = dynamic(() => import("./iso3d/stage"), { ssr: false });
import { cn } from "@/lib/utils";

type Card = { scene: SceneKey; title: string; body: string; href: string; tag?: string };
type Tab = { id: string; label: string; viewAll: string; cards: Card[] };

const TABS: Tab[] = [
  {
    id: "homes",
    label: "Rent a home",
    viewAll: "/search?mode=rent",
    cards: [
      { scene: "studio", title: "Studios & 1 BHKs", body: "Compact, fully furnished homes for one — walk to the metro, move in this month.", href: "/search?mode=rent&bhk=1" },
      { scene: "twobhk", title: "2 BHKs to share", body: "Two bedrooms, one great living room. Perfect for couples and flatmates.", href: "/search?mode=rent&bhk=2" },
      { scene: "family", title: "Family homes", body: "3 and 4 BHKs near schools and hospitals, with power backup you can count on.", href: "/search?mode=rent&bhk=3,4" },
      { scene: "villa", title: "Villas & houses", body: "Independent homes with gardens, terraces and pools — to rent or to buy.", href: "/search?category=villa,independent_house" },
    ],
  },
  {
    id: "rooms",
    label: "Rooms & co-living",
    viewAll: "/search?mode=coliving",
    cards: [
      { scene: "privateroom", title: "Private rooms", body: "Your own room in a managed home — housekeeping, Wi-Fi and meals sorted.", href: "/search?mode=coliving" },
      { scene: "shared", title: "Shared rooms & PGs", body: "Budget-friendly twin-sharing near colleges and tech parks.", href: "/search?category=pg" },
      { scene: "coliving", title: "Co-living suites", body: "Private bedroom, shared kitchen and lounge, and a community that hangs out.", href: "/search?category=coliving" },
      { scene: "flatmates", title: "Find a flatmate", body: "Swipe through people who are 90%+ compatible with how you live.", href: "/flatmates" },
    ],
  },
  {
    id: "work",
    label: "Workspaces",
    viewAll: "/workspaces",
    cards: [
      { scene: "hotdesk", title: "Hot & dedicated desks", body: "Plug in at a coworking desk by the day or the month.", href: "/search?mode=workspace&category=coworking" },
      { scene: "cabin", title: "Private cabins", body: "Lockable glass cabins for focused teams of 2 to 20.", href: "/search?mode=workspace&category=office" },
      { scene: "meeting", title: "Meeting & board rooms", body: "Screens, whiteboards and coffee — book by the hour.", href: "/search?mode=workspace" },
      { scene: "events", title: "Event spaces", body: "Host meetups, launches and workshops for up to 120 people.", href: "/search?mode=workspace&seats=100" },
      { scene: "studio_shoot", title: "Shoots & studios", body: "Lit studios for photo shoots and podcast recordings.", href: "/search?mode=workspace" },
    ],
  },
  {
    id: "owners",
    label: "For owners",
    viewAll: "/sell",
    cards: [
      { scene: "listflat", title: "List your flat", body: "Capture a 360° tour on your phone and go live in ten minutes.", href: "/sell" },
      { scene: "listoffice", title: "List an office", body: "Lease desks, cabins or whole floors to verified companies.", href: "/sell" },
      { scene: "verify", title: "Get verified", body: "DigiLocker-backed owner badge — tenants trust you before they call.", href: "/sell/verify" },
      { scene: "visits", title: "Visits on autopilot", body: "Set your hours once; tenants book slots and we confirm for you.", href: "/seller" },
    ],
  },
];

export function ExploreSpaces() {
  const [tab, setTab] = useState(TABS[0]!.id);
  const current = TABS.find((t) => t.id === tab)!;
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const updateEdges = () => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    const id = requestAnimationFrame(updateEdges);
    return () => cancelAnimationFrame(id);
  }, [tab]);


  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 320) + 24), behavior: "smooth" });
  };

  return (
    <section className="bg-[#f7f6f3] py-24 md:py-28" aria-labelledby="explore-spaces">
      <div className="container-x">
        <div className="flex items-end justify-between gap-6">
          <motion.h2
            id="explore-spaces"
            className="display text-4xl md:text-[56px]"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: [0.2, 0, 0, 1] }}
          >
            Explore every kind of <em>space</em>
          </motion.h2>
          <Link href={current.viewAll} className="group hidden shrink-0 items-center gap-2 border-b border-ink pb-1 text-sm font-semibold uppercase tracking-[0.08em] md:inline-flex">
            View all <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 flex gap-8 overflow-x-auto no-scrollbar" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("relative shrink-0 pb-4 text-lg font-semibold transition-colors md:text-xl", tab === t.id ? "text-ink" : "text-ink/30 hover:text-ink/60")}
            >
              {t.label}
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-line" />
              {tab === t.id && <motion.span layoutId="explore-underline" className="absolute inset-x-0 bottom-0 h-[3px] bg-ink" transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }} />}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}>
            <div ref={track} onScroll={updateEdges} className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 pb-4 no-scrollbar md:-mx-8 md:scroll-px-8 md:px-8">
              {current.cards.map((c, i) => (
                <SpaceCard key={c.scene} card={c} index={i} />
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="mt-4 flex items-center justify-between">
          <Link href={current.viewAll} className="text-sm font-semibold underline underline-offset-4 md:hidden">
            View all
          </Link>
          <div className="ml-auto flex gap-3">
            <button onClick={() => scrollBy(-1)} disabled={edge.start} aria-label="Previous" className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-2 disabled:opacity-25">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button onClick={() => scrollBy(1)} disabled={edge.end} aria-label="Next" className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white transition hover:bg-ink-2 disabled:opacity-25">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function SpaceCard({ card, index }: { card: Card; index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hover, setHover] = useState(false);
  return (
    <Link
      ref={ref}
      href={card.href}
      data-card
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      className="group relative flex h-[520px] w-[82%] shrink-0 snap-start flex-col overflow-hidden rounded-[16px] border border-line bg-white p-7 transition-shadow duration-300 hover:shadow-[var(--shadow-hover)] sm:w-[46%] lg:w-[calc((100%-72px)/3.6)]"
      style={{ transitionDelay: `${index * 40}ms` }}
    >
      <h3 className="text-[22px] font-semibold tracking-[-0.01em] md:text-2xl">{card.title}</h3>
      <p className="mt-3 text-[17px] leading-relaxed text-muted">{card.body}</p>
      <div className="relative -mx-6 mt-auto h-[300px]">
        <RoomRender scene={card.scene} title={card.title} hover={hover} />
      </div>
      <span className="absolute bottom-6 right-6 grid h-14 w-14 place-items-center rounded-full border-2 border-ink bg-white text-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-white">
        <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

/**
 * Path-traced render of the room (public/renders/<scene>.webp, produced by /dev/bake).
 * Falls back to the live real-time 3D stage if a render is missing.
 */
function RoomRender({ scene, title, hover }: { scene: SceneKey; title: string; hover: boolean }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed) return <Stage scene={scene} hover={hover} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/renders/${scene}.webp`}
      alt={`${title} — 3D render`}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-contain transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,0,0,1)]"
      style={{ opacity: loaded ? 1 : 0, transform: `translateY(${hover ? -8 : loaded ? 0 : 14}px) scale(${hover ? 1.045 : 1})` }}
    />
  );
}
