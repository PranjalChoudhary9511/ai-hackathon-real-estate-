"use client";

/**
 * Small "lived-in" props that give the rooms WeWork-level density: books, curtains, lamps, appliances,
 * tableware, throws, slatted timber walls, filled bookshelves. All procedural PBR geometry.
 */
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { FabricMaterial, PAL, ROOM, WoodMaterial } from "./kit";

const HALF = ROOM / 2;
const BOOK_COLORS = ["#b9654a", "#9aa98a", "#ece5da", "#2f3033", "#d9ccb9", "#6f8fa6", "#c9a24a", "#7a5638", "#e6d9c6"];

type V3 = [number, number, number];

/** A row of books standing on a surface. `dir` = axis the row runs along. */
export function Books({ x = 0, y = 0, z = 0, n = 6, dir = "x", seed = 1, lean = true }: { x?: number; y?: number; z?: number; n?: number; dir?: "x" | "z"; seed?: number; lean?: boolean }) {
  let off = 0;
  return (
    <group position={[x, y, z]}>
      {Array.from({ length: n }).map((_, i) => {
        const r = Math.abs(Math.sin(seed * 31.7 + i * 12.9));
        const h = 0.19 + r * 0.09;
        const t = 0.03 + (r * 7) % 0.025;
        const d = 0.15 + (r * 3) % 0.04;
        const c = BOOK_COLORS[(seed + i * 3) % BOOK_COLORS.length]!;
        const pos: V3 = dir === "x" ? [off + t / 2, h / 2, 0] : [0, h / 2, off + t / 2];
        off += t + 0.004;
        const tilt = lean && i === n - 1 ? 0.25 : 0;
        return (
          <mesh key={i} position={pos} rotation={dir === "x" ? [0, 0, -tilt] : [tilt, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={dir === "x" ? [t, h, d] : [d, h, t]} />
            <meshStandardMaterial color={c} roughness={0.75} />
          </mesh>
        );
      })}
    </group>
  );
}

/** A small stack of books lying flat (coffee tables, desks). */
export function BookStack({ x = 0, y = 0, z = 0, n = 3, rot = 0 }: { x?: number; y?: number; z?: number; n?: number; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[0, 0.018 + i * 0.036, 0]} rotation={[0, i * 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3 - i * 0.03, 0.034, 0.22 - i * 0.02]} />
          <meshStandardMaterial color={BOOK_COLORS[(i * 2 + 1) % BOOK_COLORS.length]} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

/** Floor-to-ceiling linen curtains either side of a window. */
export function Curtains({ wall, at, w = 1.3 }: { wall: "back" | "left"; at: number; w?: number }) {
  const rot: V3 = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: V3 = wall === "back" ? [at, 0, -HALF + 0.1] : [-HALF + 0.1, 0, at];
  return (
    <group position={pos} rotation={rot}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (w / 2 + 0.16), 0, 0]}>
          {Array.from({ length: 5 }).map((_, k) => (
            <mesh key={k} position={[(k - 2) * 0.055, 1.27, Math.sin(k * 1.7) * 0.02]} castShadow receiveShadow>
              <cylinderGeometry args={[0.04, 0.05, 2.46, 12]} />
              <FabricMaterial color="#efe8dd" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 2.52, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, w + 0.7, 10]} />
        <meshStandardMaterial color={PAL.charcoal} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Arc floor lamp with a glowing linen shade. */
export function FloorLamp({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.17, 0.03, 32]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 1.55, 10]} />
        <meshStandardMaterial color={PAL.brass} metalness={1} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.22, 0.26, 32, 1, true]} />
        <meshStandardMaterial color="#f3ead9" emissive="#ffd9a0" emissiveIntensity={0.55} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Bedside / desk table lamp. */
export function TableLamp({ x = 0, y = 0, z = 0 }: { x?: number; y?: number; z?: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <sphereGeometry args={[0.09, 24, 24]} />
        <meshStandardMaterial color="#d9cbb7" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.13, 0.16, 32, 1, true]} />
        <meshStandardMaterial color="#f3ead9" emissive="#ffd9a0" emissiveIntensity={0.6} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Built-in fridge column for the kitchen run. */
export function Fridge({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.7, 2.05, 0.64]} radius={0.02} smoothness={2} position={[0, 1.025, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#d8dadc" metalness={0.75} roughness={0.28} />
      </RoundedBox>
      <mesh position={[0, 1.3, 0.321]}>
        <planeGeometry args={[0.68, 0.006]} />
        <meshStandardMaterial color="#8e9196" />
      </mesh>
      {[0.95, 1.65].map((hy) => (
        <mesh key={hy} position={[-0.29, hy, 0.34]} castShadow>
          <boxGeometry args={[0.02, 0.34, 0.025]} />
          <meshStandardMaterial color="#6f7276" metalness={1} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

/** Counter-top clutter: kettle, fruit bowl, chopping board, jar, small herb pot. */
export function CounterProps({ x = 0, y = 0.9, z = 0 }: { x?: number; y?: number; z?: number }) {
  return (
    <group position={[x, y, z]}>
      {/* kettle */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 0.2, 24]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.25} />
      </mesh>
      <mesh position={[0.1, 0.13, 0]} rotation={[0, 0, -0.7]} castShadow>
        <cylinderGeometry args={[0.012, 0.016, 0.12, 10]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.25} />
      </mesh>
      {/* chopping board + bowl of fruit */}
      <RoundedBox args={[0.36, 0.02, 0.26]} radius={0.008} smoothness={2} position={[0.42, 0.01, 0.02]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <mesh position={[0.78, 0.05, 0]} castShadow>
        <sphereGeometry args={[0.12, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#f4f1ec" roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {[
        [0.75, 0.09, 0.02, "#e8a317"],
        [0.82, 0.09, -0.04, "#c9502c"],
        [0.8, 0.1, 0.05, "#8fae4e"],
      ].map(([fx, fy, fz, c], i) => (
        <mesh key={i} position={[fx as number, fy as number, fz as number]} castShadow>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshStandardMaterial color={c as string} roughness={0.45} />
        </mesh>
      ))}
      {/* jars */}
      {[-0.22, -0.32].map((jx, i) => (
        <mesh key={jx} position={[jx, 0.07 + i * 0.02, -0.14]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.14 + i * 0.04, 20]} />
          <meshPhysicalMaterial color="#f2ede4" roughness={0.1} transmission={0.6} thickness={0.02} />
        </mesh>
      ))}
    </group>
  );
}

/** Decorative tray with a vase & candle — for coffee tables and consoles. */
export function TableStyling({ x = 0, y = 0, z = 0, rot = 0 }: { x?: number; y?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.34, 0.02, 0.22]} radius={0.008} smoothness={2} position={[0, 0.01, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2f3033" roughness={0.35} />
      </RoundedBox>
      <mesh position={[-0.07, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 0.16, 24]} />
        <meshStandardMaterial color="#d6c3a6" roughness={0.5} />
      </mesh>
      <mesh position={[0.08, 0.05, 0.02]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.07, 24]} />
        <meshStandardMaterial color="#f7f3ea" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Chunky knit throw draped over a bed or sofa arm. */
export function Throw({ x = 0, y = 0, z = 0, rot = 0, w = 0.9, color = "#d9ccb9" }: { x?: number; y?: number; z?: number; rot?: number; w?: number; color?: string }) {
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[w, 0.045, 0.5]} radius={0.02} smoothness={3} castShadow receiveShadow>
        <FabricMaterial color={color} />
      </RoundedBox>
      <RoundedBox args={[w, 0.3, 0.04]} radius={0.018} smoothness={3} position={[0, -0.15, 0.25]} rotation={[0.12, 0, 0]} castShadow>
        <FabricMaterial color={color} />
      </RoundedBox>
    </group>
  );
}

/** Wall clock. */
export function Clock({ wall, at, y = 2.0 }: { wall: "back" | "left"; at: number; y?: number }) {
  const rot: V3 = wall === "back" ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2];
  const pos: V3 = wall === "back" ? [at, y, -HALF + 0.03] : [-HALF + 0.03, y, at];
  return (
    <group position={pos}>
      <mesh rotation={rot} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.04, 48]} />
        <meshStandardMaterial color={PAL.charcoal} roughness={0.4} />
      </mesh>
      <mesh rotation={rot} position={wall === "back" ? [0, 0, 0.021] : [0.021, 0, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.002, 48]} />
        <meshStandardMaterial color="#fbfaf7" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** Vertical timber slat feature wall panel. */
export function SlatWall({ wall, at, w = 1.6, h = 2.5 }: { wall: "back" | "left"; at: number; w?: number; h?: number }) {
  const n = Math.round(w / 0.07);
  const rot: V3 = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: V3 = wall === "back" ? [at, 0, -HALF + 0.03] : [-HALF + 0.03, 0, at];
  return (
    <group position={pos} rotation={rot}>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} position={[-w / 2 + i * (w / n) + 0.02, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, h, 0.04]} />
          <WoodMaterial />
        </mesh>
      ))}
    </group>
  );
}

/** Open bookshelf filled with books, boxes and a plant. Back against a wall. */
export function Bookshelf({ x = 0, z = 0, rot = 0, w = 1.2, h = 1.9 }: { x?: number; z?: number; rot?: number; w?: number; h?: number }) {
  const shelves = 4;
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[-w / 2, w / 2].map((sx) => (
        <mesh key={sx} position={[sx, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.03, h, 0.34]} />
          <WoodMaterial />
        </mesh>
      ))}
      {Array.from({ length: shelves + 1 }).map((_, i) => (
        <mesh key={i} position={[0, 0.04 + i * ((h - 0.06) / shelves), 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.025, 0.34]} />
          <WoodMaterial />
        </mesh>
      ))}
      {Array.from({ length: shelves }).map((_, i) => {
        const y = 0.055 + i * ((h - 0.06) / shelves);
        return (
          <group key={i}>
            <Books x={-w / 2 + 0.06} y={y} z={0} n={i % 2 ? 7 : 5} seed={i + 2} />
            {i % 2 === 0 ? (
              <mesh position={[w / 2 - 0.2, y + 0.08, 0]} castShadow>
                <cylinderGeometry args={[0.06, 0.08, 0.16, 24]} />
                <meshStandardMaterial color={i === 0 ? "#b9654a" : "#e9e4dc"} roughness={0.5} />
              </mesh>
            ) : (
              <RoundedBox args={[0.26, 0.16, 0.24]} radius={0.01} smoothness={2} position={[w / 2 - 0.2, y + 0.08, 0]} castShadow>
                <FabricMaterial color="#d9ccb9" />
              </RoundedBox>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Laptop (open) for desks. */
export function Laptop({ x = 0, y = 0.76, z = 0, rot = 0 }: { x?: number; y?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.34, 0.012, 0.24]} radius={0.005} smoothness={2} position={[0, 0.006, 0]} castShadow>
        <meshStandardMaterial color="#c9ccd0" metalness={0.85} roughness={0.3} />
      </RoundedBox>
      <group position={[0, 0.012, -0.12]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[0.34, 0.23, 0.008]} radius={0.004} smoothness={2} position={[0, 0.115, 0]} castShadow>
          <meshStandardMaterial color="#c9ccd0" metalness={0.85} roughness={0.3} />
        </RoundedBox>
        <mesh position={[0, 0.115, 0.0045]}>
          <planeGeometry args={[0.31, 0.2]} />
          <meshStandardMaterial color="#a9c3d3" emissive="#cfe0ec" emissiveIntensity={0.35} roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
}

/** Coffee mug. */
export function Cup({ x = 0, y = 0, z = 0, c = "#f7f5f1" }: { x?: number; y?: number; z?: number; c?: string }) {
  return (
    <mesh position={[x, y + 0.045, z]} castShadow>
      <cylinderGeometry args={[0.04, 0.036, 0.09, 24]} />
      <meshStandardMaterial color={c} roughness={0.35} />
    </mesh>
  );
}

/** Wall-mounted acoustic / pin board with notes (offices). */
export function PinBoard({ wall, at, y = 1.5, w = 1.2, h = 0.8 }: { wall: "back" | "left"; at: number; y?: number; w?: number; h?: number }) {
  const rot: V3 = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: V3 = wall === "back" ? [at, y, -HALF + 0.025] : [-HALF + 0.025, y, at];
  const notes = ["#e8a317", "#9aa98a", "#f7f5f1", "#b9654a", "#6f8fa6", "#f7f5f1"];
  return (
    <group position={pos} rotation={rot}>
      <RoundedBox args={[w, h, 0.03]} radius={0.01} smoothness={2} castShadow>
        <FabricMaterial color="#cdbfa9" />
      </RoundedBox>
      {notes.map((c, i) => (
        <mesh key={i} position={[-w / 2 + 0.18 + (i % 3) * (w / 3.2), h / 2 - 0.2 - Math.floor(i / 3) * 0.32, 0.017]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.06]}>
          <planeGeometry args={[0.16, 0.16]} />
          <meshStandardMaterial color={c} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/** Whiteboard on a wall. */
export function Whiteboard({ wall, at, y = 1.45, w = 1.6, h = 1.0 }: { wall: "back" | "left"; at: number; y?: number; w?: number; h?: number }) {
  const rot: V3 = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: V3 = wall === "back" ? [at, y, -HALF + 0.025] : [-HALF + 0.025, y, at];
  return (
    <group position={pos} rotation={rot}>
      <RoundedBox args={[w, h, 0.03]} radius={0.008} smoothness={2} castShadow>
        <meshStandardMaterial color="#fdfdfc" roughness={0.12} />
      </RoundedBox>
      {[0.25, 0.05, -0.15].map((ly, i) => (
        <mesh key={ly} position={[-w / 2 + 0.25 + i * 0.05, ly, 0.016]}>
          <planeGeometry args={[0.6 - i * 0.12, 0.012]} />
          <meshStandardMaterial color={i === 1 ? "#b9654a" : "#3a4a6a"} />
        </mesh>
      ))}
      <mesh position={[0, -h / 2 - 0.02, 0.03]} castShadow>
        <boxGeometry args={[w * 0.8, 0.02, 0.05]} />
        <meshStandardMaterial color="#c9ccd0" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}
