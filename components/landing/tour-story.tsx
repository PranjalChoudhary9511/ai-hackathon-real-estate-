"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { Hand, Rotate3d } from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { pano, PANOS } from "@/lib/seed/media";
import { cn } from "@/lib/utils";
import { ArrowLink } from "./motion";
import type { DemoScene } from "./pano-demo";

const PanoDemo = dynamic(() => import("./pano-demo"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-night-2" /> });

const STEPS = [
  { id: "living", label: "Living room", title: "Stand in the living room.", body: "Drag to look around. Every listing ships with a 360° capture of each room, dated, so you know it isn't a five-year-old photo." },
  { id: "kitchen", label: "Kitchen", title: "Open the kitchen.", body: "Check the counter space, the chimney, the light. Tap the hotspots to move from room to room like you're actually there." },
  { id: "bedroom", label: "Bedroom", title: "Measure the bedroom.", body: "The interactive floor plan links every room to its 360° view and real dimensions — no more guessing from a wide-angle lens." },
  { id: "bathroom", label: "Bathroom", title: "Look at the bathroom. Honestly.", body: "The room every other portal skips. Here it's mandatory — along with the balcony, the lobby and the amenities." },
  { id: "balcony", label: "Balcony", title: "Step onto the balcony.", body: "Then book a visit only for the homes that survive the tour. Fewer wasted Saturdays." },
] as const;

const SCENES: DemoScene[] = STEPS.map((s, i) => {
  const others = STEPS.filter((x) => x.id !== s.id);
  const pick = [others[i % others.length]!, others[(i + 1) % others.length]!];
  return {
    id: s.id,
    label: s.label,
    url: pano(PANOS[s.id]![0]!, 3072),
    hotspots: pick.map((o, k) => ({ to: o.id, yaw: k === 0 ? -0.9 : 1.1, pitch: -0.12 })),
  };
});

export function TourStory() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [manual, setManual] = useState<string | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const i = Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)));
    if (i !== step) {
      setStep(i);
      setManual(null);
    }
  });
  const active = manual ?? STEPS[step]!.id;
  const activeIdx = useMemo(() => STEPS.findIndex((s) => s.id === active), [active]);

  return (
    <section ref={ref} className="relative bg-night text-white lg:h-[420vh]" aria-label="360 degree tour demo">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center">
        <div className="container-x grid gap-10 py-20 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:py-0">
          <div className="flex flex-col justify-center">
            <p className="eyebrow !text-white/50">Walk in before you visit</p>
            <div className="relative mt-4 min-h-[220px] md:min-h-[200px]">
              <AnimatePresence mode="wait">
                <motion.div key={activeIdx} initial={{ opacity: 0, y: reduce ? 0 : 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -16 }} transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}>
                  <h2 className="display text-[44px] md:text-[60px]">{STEPS[activeIdx]!.title}</h2>
                  <p className="mt-4 max-w-md text-[17px] leading-relaxed text-white/70">{STEPS[activeIdx]!.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {STEPS.map((s, i) => (
                <button key={s.id} onClick={() => setManual(s.id)} className={cn("relative rounded-full px-4 py-2 text-sm font-medium transition-colors", i === activeIdx ? "text-ink" : "text-white/70 hover:text-white")}>
                  {i === activeIdx && <motion.span layoutId="tour-room" className="absolute inset-0 rounded-full bg-white" transition={{ duration: 0.3 }} />}
                  <span className="relative">{s.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-8 hidden items-center gap-3 lg:flex">
              {STEPS.map((s, i) => (
                <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
                  <motion.span className="block h-full bg-terra" initial={false} animate={{ width: i <= activeIdx ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
                </span>
              ))}
            </div>
            <div className="mt-8">
              <ArrowLink href="/search?mode=rent" dark>
                Tour homes from your sofa
              </ArrowLink>
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-[20px] bg-night-2 ring-1 ring-white/10 lg:aspect-auto lg:h-[72vh]">
            <PanoDemo scenes={SCENES} active={active} onNavigate={(id) => setManual(id)} />
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-ink/60 px-3 py-1.5 text-xs font-semibold backdrop-blur">
              <Rotate3d className="h-4 w-4 text-terra" /> Live 360° · {STEPS[activeIdx]!.label}
            </div>
            <div className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink/60 px-3 py-1.5 text-xs text-white/85 backdrop-blur">
              <Hand className="h-3.5 w-3.5" /> Drag to look around · tap a hotspot to move
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
