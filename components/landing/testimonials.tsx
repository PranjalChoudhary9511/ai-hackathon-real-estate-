"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Star } from "lucide-react";
import { SectionIntro } from "@/components/landing/motion";
import { PORTRAIT } from "@/lib/seed/media";
import { cn } from "@/lib/utils";

type Review = {
  quote: string;
  name: string;
  role: string;
  photo: string;
  rating?: 4 | 5;
};

const W = (n: number) => PORTRAIT("woman", n);
const M = (n: number) => PORTRAIT("man", n);

const ROW_A: Review[] = [
  { quote: "The 360 tour was so accurate that the visit was a formality. And the water hours were exactly as listed — first time that's happened in five Bangalore moves.", name: "Nikita S.", role: "Rented a 2 BHK in HSR Layout", photo: W(15) },
  { quote: "We added my parents to the family profile and Every Space surfaced a ground-floor flat near a hospital that we'd never have found by scrolling.", name: "Arjun & Diya", role: "Bought a 3 BHK in Hebbal", photo: M(50) },
  { quote: "Listed on Saturday, verified by Monday, three serious visits by Wednesday. Not a single broker call.", name: "Meera R.", role: "Owner, Koramangala", photo: W(22) },
  { quote: "The flatmate match said 94% and honestly it undersold it. Same sleep schedule, same obsession with a clean kitchen.", name: "Rohan K.", role: "Found a flatmate in Indiranagar", photo: M(65) },
  { quote: "I checked the commute simulation at 9 AM and 6 PM before signing. Saved me from a flat that looked close to my office but wasn't.", name: "Priya V.", role: "Rented a 1 BHK in Bellandur", photo: W(29) },
  { quote: "Power backup, khata, RERA — all marked verified with a date. My CA had nothing left to ask.", name: "Siddharth M.", role: "Bought a 2 BHK in Whitefield", photo: M(7) },
  { quote: "We booked desks for a team of eight in a day. The photos were current, and the seat price was what we actually paid.", name: "Kavya N.", role: "Founder, team of 8 in HSR", photo: W(57) },
  { quote: "No token amount, no 'sir, one more property only'. I chatted with the owner, visited once and moved in that weekend.", name: "Aditya P.", role: "Rented a studio in BTM Layout", photo: M(69) },
];

const ROW_B: Review[] = [
  { quote: "The fair-price hint told me I was asking ₹4,000 too much. Dropped it, and the flat went in a week instead of sitting for two months.", name: "Lakshmi G.", role: "Owner, Jayanagar", photo: W(99) },
  { quote: "Veg-only kitchen as an opt-in preference, not a filter on people. That's exactly how it should work.", name: "Harsh & Nidhi", role: "Rented a 2 BHK in Malleshwaram", photo: M(39) },
  { quote: "I moved from Pune without visiting even once. The dated 360 scenes matched the flat to the last switchboard.", name: "Ananya D.", role: "Rented a 1 BHK in JP Nagar", photo: W(19), rating: 4 },
  { quote: "The listing went hidden when I forgot to re-confirm for 14 days. Annoying for me, great for tenants — I get why.", name: "Vikram S.", role: "Owner, Sarjapur Road", photo: M(56), rating: 4 },
  { quote: "Saved a search for 3 BHKs near a good school and got an alert the morning one went live. We were the first visit.", name: "Sneha & Karthik", role: "Bought a 3 BHK in Yelahanka", photo: W(75) },
  { quote: "As a woman moving alone, seeing verified owners and real neighbourhood data at night mattered more than anything.", name: "Ishita B.", role: "Rented a 1 BHK in Frazer Town", photo: W(79) },
  { quote: "The co-living room had the exact bed, desk and window from the tour. Even the Wi-Fi speed was listed and true.", name: "Rahul T.", role: "Co-living in Electronic City", photo: M(86) },
  { quote: "Our AI-tagged photos and floor plan were ready before the field team even arrived. Listing took twenty minutes.", name: "Farah A.", role: "Owner, Banashankari", photo: W(63) },
];

function ReviewCard({ r }: { r: Review }) {
  const rating = r.rating ?? 5;
  return (
    <figure className="flex w-[300px] shrink-0 select-none flex-col rounded-[18px] bg-white p-6 ring-1 ring-line transition-shadow duration-300 hover:shadow-[var(--shadow-hover)] sm:w-[360px]">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={r.photo}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          draggable={false}
          className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
        />
        <figcaption className="min-w-0">
          <p className="flex items-center gap-1 font-semibold">
            <span className="truncate">{r.name}</span>
            <BadgeCheck className="h-4 w-4 shrink-0 text-terra" aria-label="Verified Every Space user" />
          </p>
          <p className="truncate text-sm text-muted">{r.role}</p>
        </figcaption>
      </div>
      <div className="mt-4 flex gap-0.5 text-marigold" aria-label={`${rating} out of 5 stars`}>
        {Array.from({ length: 5 }).map((_, k) => (
          <Star key={k} className={cn("h-4 w-4", k < rating ? "fill-current" : "text-line")} />
        ))}
      </div>
      <blockquote className="mt-3 text-[16px] leading-relaxed">“{r.quote}”</blockquote>
    </figure>
  );
}

type RowHandle = { nudge: (px: number) => void };

/**
 * A row that drifts on its own, pauses on hover, and can be dragged with the
 * mouse or swiped/scrolled on touch & trackpads. Content is rendered twice so
 * it loops seamlessly in either direction.
 */
function MovingRow({ reviews, reverse, speed = 32, handleRef }: { reviews: Review[]; reverse?: boolean; speed?: number; handleRef: React.MutableRefObject<RowHandle | null> }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dir = reverse ? -1 : 1;
    const half = () => el.scrollWidth / 2;
    let pos = reverse ? half() : 0;
    let hovering = false;
    let dragging = false;
    let idleUntil = 0;
    let last = performance.now();
    let raf = 0;
    let nudge: { amt: number; start: number; done: number } | null = null;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);

    const apply = () => {
      const h = half();
      if (h <= 0) return;
      while (pos >= h) pos -= h;
      while (pos < 0) pos += h;
      el.scrollLeft = pos;
    };
    apply();

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (nudge) {
        const p = Math.min(1, (now - nudge.start) / 550);
        const e = ease(p);
        pos += (e - nudge.done) * nudge.amt;
        nudge.done = e;
        if (p >= 1) nudge = null;
        apply();
      } else if (!reduce && !hovering && !dragging && now > idleUntil) {
        pos += dir * speed * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Native scrolls (touch swipe, trackpad, keyboard) — follow them and pause briefly.
    const onScroll = () => {
      if (Math.abs(el.scrollLeft - pos) > 2) {
        pos = el.scrollLeft;
        idleUntil = performance.now() + 1500;
        apply();
      }
    };

    // Mouse drag.
    let startX = 0;
    let startPos = 0;
    let moved = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      nudge = null;
      startX = e.clientX;
      startPos = pos;
      moved = 0;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      pos = startPos - dx;
      apply();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      idleUntil = performance.now() + 1200;
      el.style.cursor = "";
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    const onClick = (e: MouseEvent) => {
      if (moved > 5) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const onEnter = () => (hovering = true);
    const onLeave = () => (hovering = false);
    const onResize = () => apply();

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);
    window.addEventListener("resize", onResize);

    handleRef.current = {
      nudge: (px) => {
        idleUntil = performance.now() + 2500;
        nudge = { amt: px, start: performance.now(), done: 0 };
      },
    };

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
      handleRef.current = null;
    };
  }, [reverse, speed, handleRef]);

  return (
    <div
      ref={ref}
      className="no-scrollbar cursor-grab overflow-x-auto py-2 [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]"
    >
      <div className="flex w-max">
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1 || undefined} className="flex shrink-0 items-stretch gap-5 pr-5">
            {reviews.map((r) => (
              <ReviewCard key={r.name} r={r} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Testimonials() {
  const aRef = useRef<RowHandle | null>(null);
  const bRef = useRef<RowHandle | null>(null);
  const step = (sign: 1 | -1) => {
    aRef.current?.nudge(sign * 380);
    bRef.current?.nudge(sign * 380);
  };
  const all = [...ROW_A, ...ROW_B];

  return (
    <section className="bg-sand py-20 md:py-24" aria-label="Reviews from people who moved with Every Space">
      <div className="container-x flex flex-wrap items-end justify-between gap-6">
        <SectionIntro eyebrow="People who moved with Every Space" title="No surprises on *moving* day." />
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-3">
            <div className="flex -space-x-3">
              {all.slice(0, 5).map((r) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={r.name} src={r.photo} alt="" width={36} height={36} className="h-9 w-9 rounded-full object-cover ring-2 ring-sand" />
              ))}
            </div>
            <div className="text-sm leading-tight">
              <p className="flex items-center gap-1 font-semibold">
                <Star className="h-4 w-4 fill-marigold text-marigold" /> 4.9 average
              </p>
              <p className="text-muted">from verified movers</p>
            </div>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => step(-1)} aria-label="Previous reviews" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line transition hover:bg-ink hover:text-white">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next reviews" className="grid h-11 w-11 place-items-center rounded-full bg-white ring-1 ring-line transition hover:bg-ink hover:text-white">
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
      <div className="mt-10 grid gap-4">
        <MovingRow reviews={ROW_A} handleRef={aRef} />
        <MovingRow reviews={ROW_B} reverse speed={26} handleRef={bRef} />
      </div>
    </section>
  );
}
