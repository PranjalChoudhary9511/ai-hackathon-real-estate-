"use client";

/**
 * Tiny CSS-3D isometric diorama engine.
 * A scene is a list of primitives in floor coordinates (x → east, y → south, z → up, px units on a 200×200 floor).
 * Everything is real 3D (preserve-3d boxes), so it can tilt on hover and animate in.
 */
import type { CSSProperties } from "react";

export type Prim =
  | { k: "box"; x: number; y: number; z?: number; w: number; d: number; h: number; c: string; top?: string; r?: number; o?: number }
  | { k: "plate"; x: number; y: number; z?: number; w: number; d: number; c: string; r?: number; o?: number }
  | { k: "plant"; x: number; y: number; z?: number; s?: number; c?: string }
  | { k: "orb"; x: number; y: number; z: number; s: number; c: string; glow?: boolean };

export const W = 200;
export const T = 5; // wall thickness
export const H = 92; // wall height

const shade = (c: string, pct: number) => `color-mix(in oklab, ${c}, #000 ${pct}%)`;

function Box({ p }: { p: Extract<Prim, { k: "box" }> }) {
  const { w, d, h, c } = p;
  const face: CSSProperties = { position: "absolute", backfaceVisibility: "visible" };
  return (
    <>
      {/* top */}
      <div style={{ ...face, left: 0, top: 0, width: w, height: d, background: p.top ?? c, transform: `translateZ(${h}px)`, borderRadius: p.r ?? 0 }} />
      {/* south (+y) */}
      <div style={{ ...face, left: 0, top: d, width: w, height: h, background: shade(c, 10), transformOrigin: "top", transform: "rotateX(90deg)" }} />
      {/* north (-y) */}
      <div style={{ ...face, left: 0, top: 0, width: w, height: h, background: shade(c, 4), transformOrigin: "top", transform: "rotateX(90deg)" }} />
      {/* west (-x) */}
      <div style={{ ...face, left: 0, top: 0, width: h, height: d, background: shade(c, 20), transformOrigin: "left", transform: "rotateY(-90deg)" }} />
      {/* east (+x) */}
      <div style={{ ...face, left: w, top: 0, width: h, height: d, background: shade(c, 14), transformOrigin: "left", transform: "rotateY(-90deg)" }} />
    </>
  );
}

/** Camera-facing sprite (foliage, lights) — counter-rotates the scene's isometric transform. */
const BILLBOARD = "rotateZ(45deg) rotateX(-58deg)";

function Plant({ p }: { p: Extract<Prim, { k: "plant" }> }) {
  const s = (p.s ?? 1) * 0.82;
  const leaf = p.c ?? "#6f9a55";
  return (
    <>
      <Box p={{ k: "box", x: 0, y: 0, w: 10 * s, d: 10 * s, h: 9 * s, c: "#c9b8a2", top: "#5a4636" }} />
      <div
        style={{
          position: "absolute",
          left: 5 * s,
          top: 5 * s,
          width: 0,
          height: 0,
          transformStyle: "preserve-3d",
          transform: `translateZ(${8 * s}px) ${BILLBOARD}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: 26 * s,
            height: 30 * s,
            left: -13 * s,
            top: -30 * s,
            borderRadius: "48% 52% 44% 56% / 60% 58% 42% 40%",
            background: `radial-gradient(circle at 35% 30%, color-mix(in oklab, ${leaf}, #fff 25%), ${leaf} 55%, color-mix(in oklab, ${leaf}, #000 25%))`,
            boxShadow: `inset -4px -6px 10px rgba(0,0,0,.15)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            width: 16 * s,
            height: 20 * s,
            left: -2 * s,
            top: -38 * s,
            borderRadius: "50% 50% 46% 54% / 62% 60% 40% 38%",
            background: `radial-gradient(circle at 40% 30%, color-mix(in oklab, ${leaf}, #fff 30%), ${leaf} 60%)`,
          }}
        />
      </div>
    </>
  );
}

function Orb({ p }: { p: Extract<Prim, { k: "orb" }> }) {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformStyle: "preserve-3d", transform: `translateZ(${p.z}px) ${BILLBOARD}` }}>
      <div
        style={{
          position: "absolute",
          width: p.s,
          height: p.s,
          left: -p.s / 2,
          top: -p.s / 2,
          borderRadius: "50%",
          background: p.c,
          boxShadow: p.glow ? `0 0 ${p.s * 1.6}px ${p.s / 2}px color-mix(in oklab, ${p.c}, transparent 40%)` : undefined,
        }}
      />
    </div>
  );
}

export function Diorama({
  prims,
  inView,
  hover,
  scale = 1,
  floor = "#efe6da",
  slab = "#d8c9b5",
}: {
  prims: Prim[];
  inView: boolean;
  hover: boolean;
  scale?: number;
  floor?: string;
  slab?: string;
}) {
  return (
    <div className="pointer-events-none relative h-full w-full" style={{ perspective: "none" }}>
      {/* soft ground shadow */}
      <div
        className="absolute left-1/2 top-[58%] h-[38%] w-[78%] -translate-x-1/2 rounded-[50%] bg-black/15 blur-2xl transition-transform duration-500"
        style={{ transform: `translateX(-50%) scale(${hover ? 1.06 : 1})` }}
      />
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          width: W,
          height: W,
          transformStyle: "preserve-3d",
          transition: "transform 700ms cubic-bezier(.2,0,0,1)",
          transform: `translate(-50%, -50%) translateY(${hover ? -10 : 0}px) scale(${scale}) rotateX(58deg) rotateZ(${hover ? -37 : -45}deg)`,
        }}
      >
        {/* rounded slab: stacked layers fake a thick, softly-rounded base */}
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 22,
              background: i === 0 ? floor : shade(slab, 4 + i * 2),
              transform: `translateZ(${-i * 2.4}px)`,
            }}
          />
        ))}
        {prims.map((p, i) => {
          const z = ("z" in p && p.z) || 0;
          const lift = inView ? 0 : 46;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: p.x,
                top: p.y,
                width: p.k === "box" || p.k === "plate" ? p.w : 0,
                height: p.k === "box" || p.k === "plate" ? p.d : 0,
                transformStyle: "preserve-3d",
                transform: `translateZ(${z + lift}px)`,
                opacity: inView ? ("o" in p && p.o !== undefined ? p.o : 1) : 0,
                transition: `transform 700ms cubic-bezier(.2,0,0,1) ${Math.round((i / prims.length) * 650)}ms, opacity 450ms ease ${Math.round((i / prims.length) * 650)}ms`,
              }}
            >
              {p.k === "box" && <Box p={p} />}
              {p.k === "plate" && <div style={{ position: "absolute", inset: 0, background: p.c, borderRadius: p.r ?? 0, transform: "translateZ(0.6px)" }} />}
              {p.k === "plant" && <Plant p={p} />}
              {p.k === "orb" && <Orb p={p} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
