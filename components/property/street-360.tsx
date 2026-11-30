"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ArrowLeft, ArrowRight, Moon, Pause, Play, Sun } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Poi, PoiCategory } from "@/lib/types";
import { cn, distanceKm, walkMinutes } from "@/lib/utils";

/* ───────────────────────── categories ───────────────────────── */

export type Cat = PoiCategory | "shop";
interface Style { label: string; color: string; wall: string; floors: number }
export const STYLE: Record<Cat, Style> = {
  grocery: { label: "Grocery", color: "#1f7a4d", wall: "#efe6d2", floors: 3 },
  school: { label: "School", color: "#d9a21b", wall: "#f2d36b", floors: 3 },
  hospital: { label: "Hospital", color: "#c62828", wall: "#f4f4f2", floors: 6 },
  metro: { label: "Metro", color: "#7b3fbf", wall: "#d9d4e6", floors: 2 },
  gym: { label: "Gym", color: "#17171a", wall: "#cfd3d8", floors: 3 },
  cafe: { label: "Café", color: "#6b4423", wall: "#e8d5b8", floors: 3 },
  park: { label: "Park", color: "#3f8f4f", wall: "#cfe3c2", floors: 1 },
  atm: { label: "ATM / Bank", color: "#1b4fa8", wall: "#dfe5ee", floors: 2 },
  pharmacy: { label: "Pharmacy", color: "#0a8f5a", wall: "#eaf3ec", floors: 3 },
  restaurant: { label: "Restaurant", color: "#b9381e", wall: "#f0d9c8", floors: 3 },
  shop: { label: "Shop", color: "#c2562f", wall: "#ece3d6", floors: 3 },
};

export interface Place { id: string; name: string; category: Cat; km: number; real: boolean }
interface Slot { place: Place | null; x: number; side: 1 | -1; w: number; seed: number }

const FILL_WALLS = ["#e9dfd0", "#dcd2c0", "#f1e6d6", "#d9c7b0", "#e6d8c9", "#cfd6d9", "#e8d2c4", "#dfe3d3"];
const HOME_W = 14;
const SLOT = 8;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rand(seed: number) {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Street along X. Far side (z<0) holds your building; near side (z>0) faces it. */
function layout(places: Place[]): Slot[] {
  const raw: { x: number; side: 1 | -1 }[] = [];
  for (let k = -5; k <= 5; k++) raw.push({ x: k * SLOT, side: 1 });
  for (let j = 0; j < 4; j++) {
    raw.push({ x: 7 + 4 + SLOT * j, side: -1 });
    raw.push({ x: -(7 + 4 + SLOT * j), side: -1 });
  }
  raw.sort((a, b) => Math.abs(a.x) - Math.abs(b.x) || a.side - b.side);
  const slots: Slot[] = raw.map((r, i) => ({ place: places[i] ?? null, x: r.x, side: r.side, w: SLOT - 0.6, seed: hash(`${i}:${r.x}:${r.side}`) }));
  // far-end filler so the street never just stops
  for (let x = 46; x <= 130; x += 10) {
    for (const sx of [1, -1]) for (const side of [1, -1] as const) {
      if (side === 1 && x < 46) continue;
      slots.push({ place: null, x: sx * x, side, w: 9.4, seed: hash(`f${x}${sx}${side}`) });
    }
  }
  for (let x = 36; x <= 44; x += 10) for (const sx of [1, -1]) slots.push({ place: null, x: sx * x, side: -1, w: 9.4, seed: hash(`g${x}${sx}`) });
  return slots;
}

/* ───────────────────────── textures ───────────────────────── */

const cache = new Map<string, THREE.CanvasTexture>();
function tex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, opts?: { repeat?: boolean; srgb?: boolean }) {
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts?.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache.set(key, t);
  return t;
}

function signTexture(name: string, cat: Cat, sub: string) {
  const st = STYLE[cat];
  return tex(`sign:${name}:${cat}:${sub}`, 768, 192, (c) => {
    const light = cat === "hospital" || cat === "school" || cat === "pharmacy";
    c.fillStyle = cat === "hospital" ? "#ffffff" : cat === "school" ? "#16457a" : st.color;
    c.fillRect(0, 0, 768, 192);
    c.fillStyle = "rgba(255,255,255,.14)";
    c.fillRect(0, 0, 768, 10);
    c.strokeStyle = "rgba(255,255,255,.55)";
    c.lineWidth = 6;
    c.strokeRect(12, 12, 744, 168);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = cat === "hospital" ? "#b71c1c" : "#ffffff";
    let size = 84;
    const label = name.length > 26 ? name.slice(0, 25) + "…" : name;
    c.font = `800 ${size}px Arial, sans-serif`;
    while (c.measureText(label).width > 690 && size > 34) {
      size -= 4;
      c.font = `800 ${size}px Arial, sans-serif`;
    }
    c.fillText(label.toUpperCase(), 384, 82);
    c.font = "600 30px Arial, sans-serif";
    c.fillStyle = cat === "hospital" ? "#555" : light ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.8)";
    c.fillText(sub, 384, 152);
  });
}

function windowsTexture(lit: boolean) {
  return tex(`win:${lit}`, 256, 128, (c) => {
    const r = (n: number) => rand(n * 7 + 3);
    c.fillStyle = lit ? "#000" : "#ffffff";
    c.fillRect(0, 0, 256, 128);
    for (let f = 0; f < 2; f++) for (let b = 0; b < 4; b++) {
      const x = b * 64 + 12;
      const y = f * 64 + 12;
      const on = r(f * 4 + b) > 0.45;
      if (lit) c.fillStyle = on ? "#ffd9a0" : "#000";
      else c.fillStyle = on ? "#7e8fa0" : "#52606d";
      c.fillRect(x, y, 40, 42);
      if (!lit) {
        c.fillStyle = "rgba(255,255,255,.35)";
        c.fillRect(x, y, 40, 5);
        c.fillStyle = "#3b4752";
        c.fillRect(x + 19, y, 2, 42);
        c.fillStyle = "rgba(0,0,0,.18)";
        c.fillRect(x - 6, y + 44, 52, 5);
      }
    }
  }, { repeat: true, srgb: true });
}

function roadTexture() {
  return tex("road", 256, 256, (c) => {
    c.fillStyle = "#3a3d42";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${rand(i) > 0.5 ? 255 : 0},${rand(i) > 0.5 ? 255 : 0},${rand(i) > 0.5 ? 255 : 0},${rand(i + 9) * 0.06})`;
      c.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 2, 2);
    }
  }, { repeat: true });
}
function paveTexture() {
  return tex("pave", 128, 128, (c) => {
    c.fillStyle = "#b9b2a6";
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "#9d968a";
    c.lineWidth = 3;
    for (let i = 0; i <= 128; i += 32) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke();
    }
  }, { repeat: true });
}
function awningTexture(color: string) {
  return tex(`awn:${color}`, 128, 32, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : color;
      c.fillRect(i * 16, 0, 16, 32);
    }
  }, { repeat: true });
}

/* ───────────────────────── scene pieces ───────────────────────── */

function Box({ p, s, c, e, ei = 0, r }: { p: [number, number, number]; s: [number, number, number]; c: string; e?: string; ei?: number; r?: [number, number, number] }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} emissive={e ?? "#000"} emissiveIntensity={ei} roughness={0.85} />
    </mesh>
  );
}

function Tree({ x, z, seed }: { x: number; z: number; seed: number }) {
  const h = 3.4 + rand(seed) * 1.8;
  const g = ["#2f7d3e", "#3a8a45", "#2a6f39", "#4a9a4c"][seed % 4];
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.13, 0.2, h, 8]} /><meshStandardMaterial color="#5b4030" roughness={1} /></mesh>
      <mesh position={[0, h + 0.7, 0]} castShadow><icosahedronGeometry args={[1.6, 1]} /><meshStandardMaterial color={g} roughness={0.9} flatShading /></mesh>
      <mesh position={[0.7, h + 0.2, 0.3]} castShadow><icosahedronGeometry args={[1.1, 1]} /><meshStandardMaterial color={g} roughness={0.9} flatShading /></mesh>
      <mesh position={[-0.6, h + 1.4, -0.2]} castShadow><icosahedronGeometry args={[1.0, 1]} /><meshStandardMaterial color={g} roughness={0.9} flatShading /></mesh>
    </group>
  );
}

function Lamp({ x, z, night, flip }: { x: number; z: number; night: boolean; flip: boolean }) {
  const d = flip ? -1 : 1;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 3.6, 0]}><cylinderGeometry args={[0.07, 0.1, 7.2, 8]} /><meshStandardMaterial color="#444b53" /></mesh>
      <mesh position={[0, 7.1, d * 0.7]}><boxGeometry args={[0.12, 0.12, 1.5]} /><meshStandardMaterial color="#444b53" /></mesh>
      <mesh position={[0, 7.0, d * 1.35]}><boxGeometry args={[0.5, 0.12, 0.3]} /><meshStandardMaterial color="#fff6d8" emissive="#ffe9a8" emissiveIntensity={night ? 3 : 0.15} /></mesh>
    </group>
  );
}

function Car({ color, lane, offset, speed, kind }: { color: string; lane: 1 | -1; offset: number; speed: number; kind: "car" | "auto" | "bus" }) {
  const g = useRef<THREE.Group>(null);
  const x = useRef(offset);
  useFrame((_, dt) => {
    x.current += lane * -1 * speed * Math.min(dt, 0.05);
    if (x.current > 140) x.current = -140;
    if (x.current < -140) x.current = 140;
    if (g.current) g.current.position.x = x.current;
  });
  const len = kind === "bus" ? 9 : kind === "auto" ? 2.6 : 4.2;
  const hgt = kind === "bus" ? 3.1 : kind === "auto" ? 1.7 : 1.35;
  return (
    <group ref={g} position={[offset, 0, lane * 1.9]} rotation={[0, lane === 1 ? Math.PI : 0, 0]}>
      <mesh position={[0, 0.5 + hgt / 2 - 0.3, 0]} castShadow>
        <boxGeometry args={[len, hgt - 0.2, 1.8]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.2} />
      </mesh>
      {kind !== "bus" && (
        <mesh position={[-0.2, 0.5 + hgt - 0.1, 0]} castShadow>
          <boxGeometry args={[len * 0.5, 0.6, 1.6]} />
          <meshStandardMaterial color="#cfe0ea" roughness={0.2} metalness={0.3} />
        </mesh>
      )}
      {kind === "bus" && <mesh position={[0, 1.9, 0.91]}><planeGeometry args={[8.2, 0.9]} /><meshStandardMaterial color="#cfe0ea" /></mesh>}
      {[-1, 1].map((a) => [-1, 1].map((b) => (
        <mesh key={`${a}${b}`} position={[a * len * 0.33, 0.35, b * 0.9]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.35, 0.35, 0.25, 12]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
      )))}
      <mesh position={[len / 2, 0.8, 0.5]}><boxGeometry args={[0.05, 0.2, 0.3]} /><meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} /></mesh>
      <mesh position={[len / 2, 0.8, -0.5]}><boxGeometry args={[0.05, 0.2, 0.3]} /><meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} /></mesh>
    </group>
  );
}

function Walker({ z, offset, speed, color }: { z: number; offset: number; speed: number; color: string }) {
  const g = useRef<THREE.Group>(null);
  const x = useRef(offset);
  useFrame((s, dt) => {
    x.current += speed * Math.min(dt, 0.05);
    if (x.current > 60) x.current = -60;
    if (x.current < -60) x.current = 60;
    if (g.current) {
      g.current.position.x = x.current;
      g.current.position.y = Math.abs(Math.sin(s.clock.elapsedTime * 5 + offset)) * 0.05;
    }
  });
  return (
    <group ref={g} position={[offset, 0, z]}>
      <mesh position={[0, 0.5, 0]}><capsuleGeometry args={[0.16, 0.7, 4, 8]} /><meshStandardMaterial color="#2c3a52" /></mesh>
      <mesh position={[0, 1.15, 0]}><capsuleGeometry args={[0.2, 0.4, 4, 8]} /><meshStandardMaterial color={color} /></mesh>
      <mesh position={[0, 1.62, 0]}><sphereGeometry args={[0.15, 12, 10]} /><meshStandardMaterial color="#c68a62" /></mesh>
    </group>
  );
}

/** Shared storefront for every shop-like place: glass front, door, sign board, awning, roof detail. */
function Storefront({ place, w, night, color }: { place: Place; w: number; night: boolean; color: string }) {
  const st = STYLE[place.category];
  const sub = `${st.label} · ${walkMinutes(place.km)} min walk`;
  const sign = useMemo(() => signTexture(place.name, place.category, sub), [place.name, place.category, sub]);
  const awn = useMemo(() => {
    const t = awningTexture(st.color).clone();
    t.repeat.set(Math.round(w / 1.2), 1);
    t.needsUpdate = true;
    return t;
  }, [st.color, w]);
  const glow = place.category === "gym" ? "#ff4d6d" : "#ffe6b0";
  return (
    <group>
      {/* shop window + door */}
      <mesh position={[-0.4, 1.4, 0.04]}><planeGeometry args={[w - 2.6, 2.3]} /><meshStandardMaterial color="#25343b" emissive={glow} emissiveIntensity={night ? 0.9 : 0.05} roughness={0.15} metalness={0.4} /></mesh>
      <mesh position={[w / 2 - 1.1, 1.2, 0.05]}><planeGeometry args={[1.5, 2.4]} /><meshStandardMaterial color="#334a52" emissive={glow} emissiveIntensity={night ? 0.7 : 0.05} /></mesh>
      <Box p={[0, 0.12, 0.2]} s={[w - 0.4, 0.24, 0.5]} c="#8d8678" />
      {/* sign backing + board */}
      <Box p={[0, 3.45, 0.12]} s={[w - 0.6, 1.2, 0.24]} c="#222" />
      <mesh position={[0, 3.45, 0.26]}>
        <planeGeometry args={[w - 0.9, 1.0]} />
        <meshBasicMaterial map={sign} toneMapped={false} color={night ? "#ffffff" : "#e8e8e8"} />
      </mesh>
      {/* awning */}
      <mesh position={[0, 2.75, 0.75]} rotation={[0.45, 0, 0]} castShadow>
        <boxGeometry args={[w - 0.8, 0.06, 1.6]} />
        <meshStandardMaterial map={awn} roughness={0.9} />
      </mesh>
      <Box p={[0, 4.15, 0.1]} s={[w, 0.3, 0.4]} c={color} />
      {/* category extras */}
      {place.category === "grocery" && [-2.4, -1.2, 0, 1.2].map((x, i) => (
        <group key={i} position={[x * (w / 8) - 0.4, 0, 1.15]}>
          <Box p={[0, 0.3, 0]} s={[0.9, 0.6, 0.6]} c="#8a6a3f" />
          <Box p={[0, 0.66, 0]} s={[0.78, 0.14, 0.5]} c={["#d84b2a", "#f2b01e", "#58a94b", "#c0392b"][i]} />
        </group>
      ))}
      {place.category === "cafe" && [-1.8, 1.4].map((x, i) => (
        <group key={i} position={[x, 0, 1.9]}>
          <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.45, 0.45, 0.06, 16]} /><meshStandardMaterial color="#e9dcc7" /></mesh>
          <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.05, 0.05, 0.8, 8]} /><meshStandardMaterial color="#333" /></mesh>
          <mesh position={[0, 2.1, 0]}><coneGeometry args={[1.0, 0.5, 8]} /><meshStandardMaterial color={i ? "#c2562f" : "#2f6b52"} /></mesh>
          <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.03, 0.03, 1.8, 6]} /><meshStandardMaterial color="#555" /></mesh>
        </group>
      ))}
      {place.category === "pharmacy" && (
        <group position={[w / 2 - 0.2, 3.3, 0.9]}>
          <Box p={[0, 0, 0]} s={[0.12, 1.1, 1.1]} c="#fff" e="#35d68f" ei={night ? 1.4 : 0.1} />
          <Box p={[0.01, 0, 0]} s={[0.14, 0.7, 0.24]} c="#0a8f5a" e="#0a8f5a" ei={night ? 1.2 : 0.2} />
          <Box p={[0.01, 0, 0]} s={[0.14, 0.24, 0.7]} c="#0a8f5a" e="#0a8f5a" ei={night ? 1.2 : 0.2} />
        </group>
      )}
      {place.category === "restaurant" && [-2.2, 0, 2.2].map((x, i) => (
        <mesh key={i} position={[x, 2.45, 1.1]}><sphereGeometry args={[0.22, 12, 10]} /><meshStandardMaterial color="#e63b2e" emissive="#ff7a45" emissiveIntensity={night ? 1.6 : 0.2} /></mesh>
      ))}
      {place.category === "gym" && <Box p={[0, 3.45, 0.32]} s={[w - 0.3, 1.1, 0.04]} c="#000" e="#ff3d6e" ei={night ? 0.7 : 0.05} />}
      {place.category === "shop" && [-2, 0, 2].map((x, i) => (
        <Box key={i} p={[x, 1.0, 1.2]} s={[0.9, 1.7, 0.1]} c={["#d84b2a", "#2f6bd8", "#f2b01e"][i]} />
      ))}
    </group>
  );
}

function Pin({ h, color }: { h: number; color: string }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (g.current) g.current.position.y = h + Math.sin(s.clock.elapsedTime * 3) * 0.35;
  });
  return (
    <group ref={g} position={[0, h, 1.5]}>
      <mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.7, 1.5, 16]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} /></mesh>
      <mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.7, 20, 16]} /><meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} /></mesh>
      <mesh position={[0, 0.9, 0.5]}><sphereGeometry args={[0.28, 12, 10]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>
  );
}

function FacadeMaterial({ night, w, floors, wall }: { night: boolean; w: number; floors: number; wall: string }) {
  const [map, emi] = useMemo(() => {
    const a = windowsTexture(false).clone();
    const b = windowsTexture(true).clone();
    const rx = Math.max(1, Math.round(w / 3.0) / 4);
    const ry = Math.max(1, (floors - 1) / 2);
    a.repeat.set(rx, ry); b.repeat.set(rx, ry);
    a.needsUpdate = true; b.needsUpdate = true;
    return [a, b];
  }, [w, floors]);
  return <meshStandardMaterial color={wall} map={map} emissive="#ffd9a0" emissiveMap={emi} emissiveIntensity={night ? 1.3 : 0} roughness={0.9} />;
}

function Facade({ w, floors, wall, color, night }: { w: number; floors: number; wall: string; color: string; night: boolean }) {
  const upper = Math.max(0, floors - 1) * 3.2;
  return (
    <group>
      <Box p={[0, (4 + upper) / 2, -5]} s={[w, 4 + upper, 10]} c={wall} />
      {upper > 0 && (
        <mesh position={[0, 4.15 + upper / 2, 0.02]}>
          <planeGeometry args={[w - 0.5, upper - 0.3]} />
          <FacadeMaterial night={night} w={w} floors={floors} wall="#ffffff" />
        </mesh>
      )}
      <Box p={[0, 4 + upper + 0.15, 0]} s={[w + 0.2, 0.3, 0.7]} c={color} />
      {/* balconies */}
      {Array.from({ length: Math.max(0, floors - 1) }).map((_, i) => (
        <Box key={i} p={[0, 4 + i * 3.2 + 0.05, 0.4]} s={[w - 0.8, 0.12, 0.8]} c="#cfc6b6" />
      ))}
      {/* roof water tank */}
      <mesh position={[w / 4, 4 + upper + 1.1, -3]}><cylinderGeometry args={[0.8, 0.8, 1.6, 14]} /><meshStandardMaterial color="#2b2f34" /></mesh>
    </group>
  );
}

function PlaceBuilding({ place, x, side, w, seed, night, selected, onPick }: Slot & { place: Place; night: boolean; selected: boolean; onPick: (id: string) => void }) {
  const st = STYLE[place.category];
  const c = place.category;
  const wall = c === "shop" || c === "grocery" || c === "restaurant" || c === "cafe" ? FILL_WALLS[seed % FILL_WALLS.length] : st.wall;
  const floors = c === "hospital" ? 6 : st.floors;
  const heightTop = 4 + Math.max(0, floors - 1) * 3.2;
  const handlers = {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (e.delta > 6) return;
      e.stopPropagation();
      onPick(place.id);
    },
    onPointerOver: () => (document.body.style.cursor = "pointer"),
    onPointerOut: () => (document.body.style.cursor = ""),
  };
  return (
    <group position={[x, 0, side * 6.4]} rotation={[0, side === 1 ? Math.PI : 0, 0]} {...handlers}>
      {c === "park" ? (
        <Park w={w} night={night} />
      ) : c === "metro" ? (
        <MetroStation w={w} night={night} name={place.name} />
      ) : c === "atm" ? (
        <group>
          <Facade w={w} floors={st.floors} wall={wall} color={st.color} night={night} />
          <mesh position={[-w / 2 + 1.4, 1.4, 1.2]}><boxGeometry args={[2, 2.8, 1.6]} /><meshStandardMaterial color="#e9eef6" /></mesh>
          <Box p={[-w / 2 + 1.4, 2.5, 2.02]} s={[1.7, 0.5, 0.05]} c="#1b4fa8" e="#4d8dff" ei={night ? 1 : 0.1} />
          <Box p={[-w / 2 + 1.4, 1.4, 2.02]} s={[0.8, 0.6, 0.06]} c="#101820" e="#6fffd2" ei={night ? 1.4 : 0.35} />
          <Storefront place={place} w={w - 1} night={night} color={st.color} />
        </group>
      ) : c === "hospital" ? (
        <group>
          <Facade w={w + 2} floors={floors} wall={wall} color={st.color} night={night} />
          <Box p={[0, heightTop + 0.9, 0.3]} s={[2.4, 1.6, 0.3]} c="#fff" e="#ff4d4d" ei={night ? 0.6 : 0} />
          <Box p={[0, heightTop + 0.9, 0.5]} s={[1.5, 0.45, 0.1]} c="#c62828" />
          <Box p={[0, heightTop + 0.9, 0.5]} s={[0.45, 1.3, 0.1]} c="#c62828" />
          <Box p={[w / 2 - 1, 1.2, 2.2]} s={[2.6, 0.2, 3]} c="#7a8088" />
          <Box p={[w / 2 - 1, 3, 1.4]} s={[2.8, 0.2, 3.4]} c="#cfd3d8" />
          <Storefront place={place} w={w} night={night} color={st.color} />
        </group>
      ) : c === "school" ? (
        <group>
          <Facade w={w} floors={st.floors} wall={wall} color="#16457a" night={night} />
          {[-1, 1].map((s) => <Box key={s} p={[s * (w / 2 - 0.4), 1.6, 3.6]} s={[0.7, 3.2, 0.7]} c="#d9c7b0" />)}
          <Box p={[0, 3.3, 3.6]} s={[w - 0.4, 0.2, 0.4]} c="#16457a" />
          <mesh position={[w / 2 - 1.4, 8, 1]}><cylinderGeometry args={[0.05, 0.05, 6, 6]} /><meshStandardMaterial color="#ddd" /></mesh>
          <Box p={[w / 2 - 0.8, 10.2, 1]} s={[1.5, 0.9, 0.05]} c="#f28c28" />
          <Storefront place={place} w={w} night={night} color="#16457a" />
        </group>
      ) : (
        <group>
          <Facade w={w} floors={floors} wall={wall} color={st.color} night={night} />
          <Storefront place={place} w={w} night={night} color={st.color} />
        </group>
      )}
      {selected && <Pin h={heightTop + 3.2} color={st.color} />}
    </group>
  );
}

function Park({ w, night }: { w: number; night: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.02, -4]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, 9]} /><meshStandardMaterial color="#5aa152" roughness={1} /></mesh>
      <mesh position={[0, 0.03, -2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.6, 8]} /><meshStandardMaterial color="#d8c9a6" /></mesh>
      {[-1, 1].map((s) => <Box key={s} p={[s * (w / 2 - 0.2), 1.2, 0.2]} s={[0.4, 2.4, 0.4]} c="#3b3f45" />)}
      <Box p={[0, 2.5, 0.2]} s={[w, 0.4, 0.3]} c="#2f6b3f" />
      {[-2.6, 2.6].map((x, i) => (
        <group key={i} position={[x, 0, -3]}>
          <Box p={[0, 0.5, 0]} s={[1.6, 0.12, 0.5]} c="#7a5230" />
          <Box p={[0, 0.9, -0.22]} s={[1.6, 0.5, 0.08]} c="#7a5230" />
        </group>
      ))}
      {[-2.8, 0, 2.8].map((x, i) => <Tree key={i} x={x} z={-6 - (i % 2) * 1.5} seed={i + 4} />)}
      {[-3.4, 3.4].map((x, i) => <Tree key={i} x={x} z={-1.2} seed={i + 9} />)}
      <Box p={[0, 3.1, 0.35]} s={[5.2, 0.9, 0.08]} c="#1f6a3a" e="#3fbf6a" ei={night ? 0.5 : 0} />
    </group>
  );
}

function MetroStation({ w, night, name }: { w: number; night: boolean; name: string }) {
  const sign = useMemo(() => signTexture(name, "metro", "Metro · Purple line"), [name]);
  return (
    <group>
      <Box p={[0, 4.4, -3]} s={[w, 0.8, 6]} c="#b9b3c9" />
      <Box p={[0, 5.5, -3]} s={[w - 0.6, 1.3, 5.4]} c="#7b3fbf" />
      {[-1, 1].map((s) => <Box key={s} p={[s * (w / 2 - 0.5), 2.2, -3]} s={[0.8, 4.4, 1]} c="#9d98a8" />)}
      <mesh position={[0, 6.5, 0.1]}><planeGeometry args={[w - 1, 1.5]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {Array.from({ length: 9 }).map((_, i) => <Box key={i} p={[0, 0.2 + i * 0.5, 0.6 + (8 - i) * 0.45]} s={[2.4, 0.5, 0.5]} c="#cfc9d8" />)}
      <Box p={[-1.6, 3, 2]} s={[0.15, 6, 0.15]} c="#7b3fbf" />
      <Box p={[0, 3.9, 2.2]} s={[3.4, 0.2, 3.4]} c="#7b3fbf" e="#b27dff" ei={night ? 0.8 : 0} />
      <Box p={[0, 7.5, -3]} s={[w, 0.2, 6.4]} c="#6a6578" />
    </group>
  );
}

function Filler({ x, side, w, seed, night }: Slot & { night: boolean }) {
  const floors = 3 + (seed % 4);
  const wall = FILL_WALLS[seed % FILL_WALLS.length];
  const accent = ["#c2562f", "#3b6fd8", "#2e6b52", "#8a5a2b", "#7b3fbf"][seed % 5];
  const shutter = tex("shutter", 64, 64, (c) => {
    c.fillStyle = "#8f9aa3"; c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#79848d";
    for (let i = 0; i < 64; i += 6) c.fillRect(0, i, 64, 2);
  });
  return (
    <group position={[x, 0, side * 6.4]} rotation={[0, side === 1 ? Math.PI : 0, 0]}>
      <Facade w={w} floors={floors} wall={wall} color={accent} night={night} />
      <mesh position={[-w / 4, 1.5, 0.05]}><planeGeometry args={[w / 2 - 1, 2.8]} /><meshStandardMaterial map={shutter} /></mesh>
      <mesh position={[w / 4 + 0.6, 1.3, 0.05]}><planeGeometry args={[1.8, 2.6]} /><meshStandardMaterial color="#4b3a2e" /></mesh>
      <Box p={[0, 0.12, 0.2]} s={[w - 0.4, 0.24, 0.5]} c="#8d8678" />
    </group>
  );
}

/** Your building: tall apartment block with entrance gate, name board and a glowing home marker. */
function HomeBuilding({ title, night, selected, onPick }: { title: string; night: boolean; selected: boolean; onPick: (id: string) => void }) {
  const floors = 8;
  const top = 4 + (floors - 1) * 3.2;
  const sign = useMemo(() => signTexture(title.replace(/ in .*$/, ""), "shop", "Your building"), [title]);
  const wall = "#e7ddcc";
  return (
    <group
      position={[0, 0, -6.4]}
      onClick={(e) => { if (e.delta > 6) return; e.stopPropagation(); onPick("home"); }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <Facade w={HOME_W} floors={floors} wall={wall} color="#c2562f" night={night} />
      {/* podium + entrance */}
      <Box p={[0, 2, 0.15]} s={[HOME_W - 0.4, 4, 0.3]} c="#d8c7ad" />
      <mesh position={[0, 1.5, 0.35]}><planeGeometry args={[4.6, 3]} /><meshStandardMaterial color="#25343b" emissive="#ffe6b0" emissiveIntensity={night ? 0.9 : 0.05} roughness={0.15} metalness={0.4} /></mesh>
      <Box p={[0, 3.35, 0.6]} s={[5.4, 0.3, 1.4]} c="#c2562f" />
      <mesh position={[0, 3.9, 0.4]}><planeGeometry args={[6.4, 1.6]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {/* gate + security cabin + compound wall */}
      {[-1, 1].map((s) => <Box key={s} p={[s * 5.6, 0.6, 3.4]} s={[3.4, 1.2, 0.3]} c="#cbbfa9" />)}
      <Box p={[-2.6, 0.9, 3.4]} s={[0.4, 1.8, 0.4]} c="#8a6a3f" />
      <Box p={[2.6, 0.9, 3.4]} s={[0.4, 1.8, 0.4]} c="#8a6a3f" />
            <Box p={[4.4, 1.4, 1.8]} s={[1.6, 2.8, 1.6]} c="#f4efe4" />
      <mesh position={[0, 0.02, 1.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[HOME_W, 3.4]} /><meshStandardMaterial color="#7c7a74" /></mesh>
      <Tree x={-5.2} z={1.8} seed={21} />
      <Tree x={5.8} z={2.2} seed={23} />
      {selected && <Pin h={top + 3.2} color="#c2562f" />}
      <mesh position={[HOME_W / 2 - 1.2, top + 1.6, 0]}><boxGeometry args={[0.1, 0.1, 0.1]} /><meshBasicMaterial color="#fff" /></mesh>
    </group>
  );
}

function Street({ night, slots, onPick, selected, title }: { night: boolean; slots: Slot[]; onPick: (id: string) => void; selected: string | null; title: string }) {
  const road = useMemo(() => { const t = roadTexture().clone(); t.repeat.set(60, 2); t.needsUpdate = true; return t; }, []);
  const pave = useMemo(() => { const t = paveTexture().clone(); t.repeat.set(80, 1); t.needsUpdate = true; return t; }, []);
  const ground = useMemo(() => { const t = paveTexture().clone(); t.repeat.set(120, 120); t.needsUpdate = true; return t; }, []);
  const lamps = useMemo(() => Array.from({ length: 16 }, (_, i) => -105 + i * 14), []);
  const trees = useMemo(() => Array.from({ length: 18 }, (_, i) => -102 + i * 12 + 6), []);
  const ring = useMemo(() => Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2;
    const r = 120 + rand(i) * 40;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, h: 20 + rand(i + 5) * 55, w: 14 + rand(i + 9) * 16, c: ["#aab4c0", "#b8b4ae", "#a2aab3"][i % 3] };
  }), []);
  const dashes = useMemo(() => Array.from({ length: 50 }, (_, i) => -122 + i * 5), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[600, 600]} /><meshStandardMaterial color="#8a8f7e" map={ground} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[600, 8]} /><meshStandardMaterial map={road} roughness={0.95} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.16, s * 5.2]} receiveShadow><planeGeometry args={[600, 2.4]} /><meshStandardMaterial map={pave} /></mesh>
          <Box p={[0, 0.08, s * 4.05]} s={[600, 0.16, 0.2]} c="#cfc9bd" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, s * 3.6]}><planeGeometry args={[600, 0.12]} /><meshBasicMaterial color="#f2f2f2" /></mesh>
        </group>
      ))}
      {dashes.map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, 0]}><planeGeometry args={[2.4, 0.18]} /><meshBasicMaterial color="#f5d44a" /></mesh>)}
      {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[22, 0.02, -3 + i * 1.2]}><planeGeometry args={[3, 0.6]} /><meshBasicMaterial color="#f2f2f2" /></mesh>)}

      {lamps.map((x, i) => <Lamp key={x} x={x} z={(i % 2 ? 1 : -1) * 4.9} night={night} flip={i % 2 === 0 ? false : true} />)}
      {trees.map((x, i) => { const near = i % 2 === 0; return <Tree key={x} x={x + (near ? 0 : 3)} z={(near ? 1 : -1) * 4.85} seed={i + 40} />; })}

      <HomeBuilding title={title} night={night} selected={selected === "home"} onPick={onPick} />
      {slots.map((s, i) => s.place
        ? <PlaceBuilding key={i} {...s} place={s.place} night={night} selected={selected === s.place.id} onPick={onPick} />
        : <Filler key={i} {...s} night={night} />)}

      <Car color="#c0392b" lane={-1} offset={-30} speed={7} kind="car" />
      <Car color="#f2b01e" lane={-1} offset={25} speed={5} kind="auto" />
      <Car color="#e8e8ea" lane={1} offset={18} speed={8} kind="car" />
      <Car color="#2f6bd8" lane={1} offset={-50} speed={6} kind="bus" />
      <Car color="#2e6b52" lane={-1} offset={80} speed={6.5} kind="car" />
      {[["#d84b2a", -12, 1.2], ["#3b6fd8", 15, -1.1], ["#58a94b", -35, 1.0], ["#f2b01e", 40, -1.3], ["#7b3fbf", 6, 0.9], ["#c2562f", -22, -1.0]].map(([c, o, sp], i) => (
        <Walker key={i} z={(i % 2 ? 1 : -1) * 5.2} offset={o as number} speed={sp as number} color={c as string} />
      ))}

      {ring.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]}><boxGeometry args={[b.w, b.h, b.w]} /><meshStandardMaterial color={b.c} roughness={1} /></mesh>
      ))}
    </group>
  );
}

function Sky({ night }: { night: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(night ? "#050b1f" : "#4f93d8") },
      mid: { value: new THREE.Color(night ? "#1b2748" : "#a9d2f2") },
      low: { value: new THREE.Color(night ? "#3a3350" : "#f6e6cc") },
    },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low; void main(){ float h = clamp(vP.y,0.0,1.0); vec3 c = mix(low, mid, smoothstep(0.0,0.18,h)); c = mix(c, top, smoothstep(0.15,0.8,h)); gl_FragColor = vec4(c,1.0); }",
  }), [night]);
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[480, 24, 16]} /></mesh>;
}

/* ───────────────────────── camera rig ───────────────────────── */

export interface Target { x: number; yaw: number; pitch: number; n: number }
interface View { x: number; yaw: number }

function Rig({ target, auto, onView, onTouch }: { target: Target; auto: boolean; onView: (v: View) => void; onTouch: () => void }) {
  const gl = useThree((t) => t.gl);
  const s = useRef({ x: 0, yaw: 0, pitch: 0.16, tx: 0, tyaw: 0, tpitch: 0.16, fov: 92, drag: false, flying: false, px: 0, py: 0, t: 0 });
  useEffect(() => {
    const r = s.current;
    r.tx = target.x;
    r.tpitch = target.pitch;
    let d = target.yaw - r.yaw;
    d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    r.tyaw = r.yaw + d;
    r.flying = true;
  }, [target]);
  useEffect(() => {
    const el = gl.domElement;
    const r = s.current;
    const down = (e: PointerEvent) => { r.drag = true; r.px = e.clientX; r.py = e.clientY; r.flying = false; onTouch(); };
    const move = (e: PointerEvent) => {
      if (!r.drag) return;
      const k = (r.fov / 92) * 0.0052;
      r.yaw -= (e.clientX - r.px) * k;
      r.pitch = THREE.MathUtils.clamp(r.pitch + (e.clientY - r.py) * k, -0.5, 0.75);
      r.tyaw = r.yaw; r.tpitch = r.pitch;
      r.px = e.clientX; r.py = e.clientY;
    };
    const up = () => { r.drag = false; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); r.fov = THREE.MathUtils.clamp(r.fov + e.deltaY * 0.04, 50, 108); onTouch(); };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [gl, onTouch]);
  useFrame((state, dt) => {
    const r = s.current;
    const d = Math.min(dt, 0.05);
    r.x = THREE.MathUtils.damp(r.x, r.tx, 3.2, d);
    if (r.flying) {
      r.yaw = THREE.MathUtils.damp(r.yaw, r.tyaw, 3.2, d);
      r.pitch = THREE.MathUtils.damp(r.pitch, r.tpitch, 3.2, d);
      if (Math.abs(r.yaw - r.tyaw) < 0.002 && Math.abs(r.x - r.tx) < 0.02) r.flying = false;
    } else if (auto && !r.drag) {
      r.yaw += d * 0.1;
      r.tyaw = r.yaw;
    }
    const cam = state.camera as THREE.PerspectiveCamera;
    cam.position.set(r.x, 1.65, 0.0);
    cam.rotation.order = "YXZ";
    cam.rotation.set(r.pitch, r.yaw, 0);
    if (Math.abs(cam.fov - r.fov) > 0.01) { cam.fov = THREE.MathUtils.damp(cam.fov, r.fov, 8, d); cam.updateProjectionMatrix(); }
    r.t += d;
    if (r.t > 0.1) { r.t = 0; onView({ x: r.x, yaw: r.yaw }); }
  });
  return null;
}

function Lights({ night }: { night: boolean }) {
  return (
    <>
      <fog attach="fog" args={[night ? "#1b2240" : "#d9e6f2", 70, night ? 230 : 330]} />
      <hemisphereLight args={[night ? "#5a6a9a" : "#cfe6ff", night ? "#2a2a33" : "#a79d8a", night ? 1.0 : 1.0]} />
      <directionalLight position={[-40, 60, 30]} intensity={night ? 0.25 : 2.6} color={night ? "#8fa8ff" : "#fff1d6"} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={50} shadow-camera-bottom={-50} shadow-camera-far={180} />
    </>
  );
}

/* ───────────────────────── real-world data (OpenStreetMap) ───────────────────────── */

function classify(t: Record<string, string>): Cat | null {
  const a = t.amenity, s = t.shop, l = t.leisure;
  if (t.railway === "station" || t.station === "subway" || t.railway === "subway_entrance" || (t.public_transport === "station" && t.subway === "yes")) return "metro";
  if (a === "cafe") return "cafe";
  if (a === "restaurant" || a === "fast_food" || a === "food_court" || s === "bakery") return "restaurant";
  if (a === "pharmacy" || s === "chemist") return "pharmacy";
  if (a === "hospital" || a === "clinic" || a === "doctors") return "hospital";
  if (a === "school" || a === "college" || a === "kindergarten") return "school";
  if (a === "atm" || a === "bank") return "atm";
  if (l === "park" || l === "garden" || l === "playground") return "park";
  if (l === "fitness_centre" || a === "gym") return "gym";
  if (s === "supermarket" || s === "convenience" || s === "greengrocer" || s === "grocery" || s === "general") return "grocery";
  if (s) return "shop";
  return null;
}

async function fetchReal(lat: number, lng: number, signal: AbortSignal) {
  const key = `osm:${lat.toFixed(4)},${lng.toFixed(4)}`;
  try {
    const hit = sessionStorage.getItem(key);
    if (hit) return JSON.parse(hit) as { places: (Omit<Place, "km"> & { lat: number; lng: number })[]; road: string | null };
  } catch {}
  const q = `[out:json][timeout:9];(node(around:380,${lat},${lng})[name][shop];node(around:380,${lat},${lng})[name][amenity~"^(cafe|restaurant|pharmacy|hospital|clinic|school|college|atm|bank|fast_food)$"];node(around:380,${lat},${lng})[name][leisure~"^(park|garden|fitness_centre)$"];node(around:600,${lat},${lng})[name][railway=station];way(around:70,${lat},${lng})[highway][name];);out center tags 120;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), signal });
  if (!res.ok) throw new Error("overpass");
  const json = (await res.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
  const places: (Omit<Place, "km"> & { lat: number; lng: number })[] = [];
  let road: { name: string; d: number } | null = null;
  for (const e of json.elements) {
    const t = e.tags ?? {};
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
    if (la == null || lo == null || !t.name) continue;
    if (e.type === "way") {
      const d = distanceKm({ lat, lng }, { lat: la, lng: lo });
      if (!road || d < road.d) road = { name: t.name, d };
      continue;
    }
    const category = classify(t);
    if (category) places.push({ id: `osm-${e.id}`, name: t.name, category, real: true, lat: la, lng: lo });
  }
  const out = { places, road: road?.name ?? null };
  try { sessionStorage.setItem(key, JSON.stringify(out)); } catch {}
  return out;
}

/* ───────────────────────── component ───────────────────────── */

export default function Street360({ lat, lng, title, pois, localityName }: { lat: number; lng: number; title: string; pois: Poi[]; localityName: string }) {
  const [night, setNight] = useState(false);
  const [auto, setAuto] = useState(true);
  const [selected, setSelected] = useState<string | null>("home");
  const [target, setTarget] = useState<Target>({ x: 0, yaw: 0, pitch: 0.2, n: 0 });
  const [view, setView] = useState<View>({ x: 0, yaw: 0 });
  const [real, setReal] = useState<{ places: (Omit<Place, "km"> & { lat: number; lng: number })[]; road: string | null } | null>(null);
  const [visible, setVisible] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 10000);
    fetchReal(lat, lng, ac.signal).then(setReal).catch(() => {}).finally(() => clearTimeout(timer));
    return () => { ac.abort(); clearTimeout(timer); };
  }, [lat, lng]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const places = useMemo<Place[]>(() => {
    const home = { lat, lng };
    const seeded: Place[] = pois.map((p) => ({ id: p.id, name: p.name, category: p.category, km: distanceKm(home, p), real: false }));
    const osm: Place[] = (real?.places ?? []).map((p) => ({ id: p.id, name: p.name, category: p.category, km: distanceKm(home, p), real: true }));
    const seen = new Set<string>();
    const all = [...osm, ...seeded].filter((p) => { const k = p.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.km - b.km);
    // nearest of each category first, then the next closest, so the street shows variety
    const picked: Place[] = [];
    const used = new Set<Cat>();
    for (const p of all) if (!used.has(p.category)) { used.add(p.category); picked.push(p); }
    for (const p of all) if (picked.length < 19 && !picked.includes(p)) picked.push(p);
    return picked.sort((a, b) => a.km - b.km);
  }, [pois, real, lat, lng]);

  const slots = useMemo(() => layout(places), [places]);
  const placed = useMemo(() => slots.filter((s) => s.place), [slots]);
  const roadName = real?.road ?? `${localityName} Main Road`;
  const sel = selected && selected !== "home" ? places.find((p) => p.id === selected) ?? null : null;

  const fly = useCallback((id: string) => {
    setAuto(false);
    setSelected(id);
    if (id === "home") { setTarget((t) => ({ x: 0, yaw: 0, pitch: 0.28, n: t.n + 1 })); return; }
    const s = slots.find((x) => x.place?.id === id);
    if (!s) return;
    setTarget((t) => ({ x: s.x, yaw: s.side === 1 ? Math.PI : 0, pitch: 0.06, n: t.n + 1 }));
  }, [slots]);

  const walk = useCallback((dir: 1 | -1) => {
    setAuto(false);
    setTarget((t) => ({ x: THREE.MathUtils.clamp(Math.round(view.x / 8) * 8 + dir * 8, -48, 48), yaw: view.yaw, pitch: t.pitch, n: t.n + 1 }));
  }, [view]);

  const touch = useCallback(() => setAuto(false), []);
  const heading = ((((-view.yaw * 180) / Math.PI) % 360) + 360) % 360;

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={wrap}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") walk(1); if (e.key === "ArrowLeft") walk(-1); }}
        className="relative aspect-[4/3] touch-none select-none overflow-hidden rounded-[16px] bg-sand outline-none md:aspect-[16/10]"
      >
        <Canvas
          shadows
          dpr={[1, 1.75]}
          frameloop={visible ? "always" : "never"}
          camera={{ fov: 92, near: 0.1, far: 700, position: [0, 1.65, 0] }}
          gl={{ antialias: true }}
          style={{ position: "absolute", inset: 0, cursor: "grab" }}
        >
          <Sky night={night} />
          <Lights night={night} />
          <Street night={night} slots={slots} onPick={fly} selected={selected} title={title} />
          <Rig target={target} auto={auto} onView={setView} onTouch={touch} />
        </Canvas>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">{roadName}</span>
          <span className="rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm">360° · drag to look around · scroll to zoom</span>
        </div>
        <div className="absolute right-3 top-3 flex gap-2">
          <button onClick={() => setAuto((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">
            {auto ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />} {auto ? "Pause" : "Auto-look"}
          </button>
          <button onClick={() => setNight((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold shadow-sm">
            {night ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />} {night ? "Day" : "Night"}
          </button>
        </div>

        <div className="absolute bottom-3 left-3 flex items-center gap-2">
          <button onClick={() => walk(-1)} aria-label="Walk left" className="grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm"><ArrowLeft className="h-4 w-4" /></button>
          <button onClick={() => walk(1)} aria-label="Walk right" className="grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm"><ArrowRight className="h-4 w-4" /></button>
          <button onClick={() => fly("home")} className="rounded-full bg-terra px-3 py-2 text-xs font-semibold text-white shadow-sm">Your building</button>
        </div>

        {/* mini-map */}
        <svg viewBox="-56 -20 112 40" className="pointer-events-none absolute bottom-3 right-3 w-[132px] rounded-[8px] sm:w-[170px] bg-white/90 shadow-sm" aria-hidden>
          <rect x="-56" y="-4" width="112" height="8" fill="#9aa0a6" />
          <line x1="-56" y1="0" x2="56" y2="0" stroke="#f5d44a" strokeWidth="0.4" strokeDasharray="2 2" />
          <rect x="-7" y="-14" width="14" height="8" fill="#c2562f" rx="1" />
          {placed.map((s, i) => (
            <rect key={i} x={s.x - 3.2} y={s.side === 1 ? 6 : -13} width="6.4" height="6" rx="0.8" fill={STYLE[s.place!.category].color} opacity={selected === s.place!.id ? 1 : 0.7} stroke={selected === s.place!.id ? "#000" : "none"} strokeWidth="0.6" />
          ))}
          <g transform={`translate(${view.x} 0)`}>
            <path d={`M0 0 L${-Math.sin(view.yaw - 0.7) * 11} ${-Math.cos(view.yaw - 0.7) * 11} L${-Math.sin(view.yaw + 0.7) * 11} ${-Math.cos(view.yaw + 0.7) * 11} Z`} fill="rgba(194,86,47,.35)" />
            <circle r="1.6" fill="#c2562f" stroke="#fff" strokeWidth="0.6" />
          </g>
        </svg>
        <span className="pointer-events-none absolute bottom-[58px] right-4 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums shadow-sm">{Math.round(heading)}°</span>

        {sel && (
          <div className="pointer-events-none absolute inset-x-3 bottom-14 mx-auto w-fit max-w-[88%] rounded-[12px] bg-white/96 px-4 py-2.5 text-sm shadow-lg md:left-1/2 md:-translate-x-1/2">
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: STYLE[sel.category].color }} />
            <b>{sel.name}</b>
            <span className="ml-2 text-muted">{STYLE[sel.category].label} · {(sel.km * 1000).toFixed(0)} m · {walkMinutes(sel.km)} min walk</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-[16px] border border-line bg-white p-5">
          <h4 className="font-semibold">On {roadName}</h4>
          <p className="mt-1 text-xs text-muted">
            {real ? `${real.places.length} real places from OpenStreetMap + listing data.` : "Showing listed nearby places; loading real shops from OpenStreetMap…"} Tap one to walk up to its shopfront.
          </p>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 [&>li]:border-b [&>li]:border-line">
            <li>
              <button onClick={() => fly("home")} className={cn("flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-terra", selected === "home" && "text-terra")}>
                <span className="h-2.5 w-2.5 rounded-full bg-terra" /> <span className="flex-1 truncate font-semibold">Your building</span> <span className="text-muted">0 m</span>
              </button>
            </li>
            {places.map((p) => (
              <li key={p.id}>
                <button onClick={() => fly(p.id)} className={cn("flex w-full items-center gap-3 py-2.5 text-left text-sm hover:text-terra", selected === p.id && "text-terra")}>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STYLE[p.category].color }} />
                  <span className="flex-1 truncate">{p.name}<span className="ml-1.5 text-xs text-muted">{STYLE[p.category].label}</span></span>
                  <span className="text-muted num">{walkMinutes(p.km)} min</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="px-1 text-[11px] leading-relaxed text-muted">
          The street scene is an illustrative reconstruction: names and walking times come from real map data, building shapes are generic. Use the Map tab for the exact road layout.
        </p>
      </div>
    </div>
  );
}
