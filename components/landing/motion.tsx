"use client";

import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.2, 0, 0, 1] as const;

/** Headline that reveals word-by-word from behind a mask. Use `*word*` for italic accent words. */
export function SplitWords({ text, className, delay = 0, as = "h2", inView = true }: { text: string; className?: string; delay?: number; as?: "h1" | "h2" | "h3"; inView?: boolean }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");
  const Tag = motion[as];
  const container = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.07, delayChildren: delay } },
  };
  const word = {
    hidden: { y: reduce ? 0 : "110%", opacity: reduce ? 0 : 1 },
    show: { y: "0%", opacity: 1, transition: { duration: reduce ? 0.2 : 0.8, ease: EASE } },
  };
  return (
    <Tag
      className={cn("display", className)}
      variants={container}
      initial="hidden"
      {...(inView ? { whileInView: "show", viewport: { once: true, margin: "-80px" } } : { animate: "show" })}
    >
      {words.map((w, i) => {
        const italic = w.startsWith("*") && w.replace(/[.,!?]$/, "").endsWith("*");
        const clean = w.replace(/\*/g, "");
        return (
          <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span variants={word} className={cn("inline-block", italic && "italic")}>
              {clean}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}

/** Eyebrow + headline + optional body that fade up with a stagger. */
export function SectionIntro({ eyebrow, title, body, className, dark, center }: { eyebrow: string; title: string; body?: string; className?: string; dark?: boolean; center?: boolean }) {
  const reduce = useReducedMotion();
  const item = { hidden: { opacity: 0, y: reduce ? 0 : 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };
  return (
    <motion.div
      className={cn("max-w-2xl", center && "mx-auto text-center", className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-80px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
    >
      <motion.p variants={item} className={cn("eyebrow", dark && "!text-white/50")}>
        {eyebrow}
      </motion.p>
      <SplitWords text={title} className={cn("mt-3 text-[40px] md:text-[56px]", dark && "text-white")} />
      {body && (
        <motion.p variants={item} className={cn("mt-4 text-[17px] leading-relaxed", dark ? "text-white/70" : "text-muted")}>
          {body}
        </motion.p>
      )}
    </motion.div>
  );
}

/** Image that wipes in with a clip-path when scrolled into view, with gentle parallax. */
export function ClipImage({ src, alt, className, parallax = 40, from = "bottom" }: { src: string; alt: string; className?: string; parallax?: number; from?: "bottom" | "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-parallax, parallax]);
  // Observe an unclipped wrapper: browsers report fully clip-pathed elements as not intersecting.
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const hidden = from === "bottom" ? "inset(100% 0% 0% 0%)" : from === "left" ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)";
  return (
    <div ref={ref} className={cn("relative rounded-[16px]", className)}>
      <motion.div
        className="absolute inset-0 overflow-hidden rounded-[inherit] bg-sand"
        initial={{ clipPath: reduce ? "inset(0% 0% 0% 0%)" : hidden }}
        animate={inView ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
        transition={{ duration: 1.1, ease: EASE }}
      >
        <motion.img src={src} alt={alt} loading="lazy" style={{ y, scale: 1.15 }} className="absolute inset-0 h-full w-full object-cover" />
      </motion.div>
    </div>
  );
}

export function ArrowLink({ href, children, className, dark }: { href: string; children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <Link href={href} className={cn("group/arrow inline-flex items-center gap-1.5 text-[15px] font-semibold", dark ? "text-white" : "text-ink", className)}>
      <span className="border-b border-current/30 pb-0.5 transition-colors group-hover/arrow:border-current">{children}</span>
      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(.2,0,0,1)] group-hover/arrow:translate-x-1" />
    </Link>
  );
}

export function FadeUp({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={{ opacity: 0, y: reduce ? 0 : 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.55, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}
