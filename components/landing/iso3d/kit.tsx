"use client";

/**
 * Photoreal-ish isometric room kit (React Three Fiber).
 * Units are metres. The room is 5×5 m centred on the origin; walls stand on the back (−z) and left (−x) edges,
 * so the orthographic camera at (+x, +y, +z) looks into the open corner — the classic diorama view.
 * Furniture comes from Poly Haven (CC0, PBR-textured glTF); architecture is modelled here with PBR materials.
 */
import { RoundedBox, useGLTF, useTexture } from "@react-three/drei";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";

const PH = "https://dl.polyhaven.org/file/ph-assets";
export const modelUrl = (id: string) => `${PH}/Models/gltf/1k/${id}/${id}_1k.gltf`;
const tex = (id: string, map: string) => `${PH}/Textures/jpg/1k/${id}/${id}_${map}_1k.jpg`;
export const HDRI = `${PH}/HDRIs/hdr/1k/studio_small_09_1k.hdr`;

/* Poly Haven glTFs reference "textures/<file>" next to the .gltf, but the CDN serves them from Models/jpg/1k/<id>/. */
if (typeof window !== "undefined") {
  THREE.DefaultLoadingManager.setURLModifier((url) => {
    const m = url.match(/Models\/gltf\/1k\/([^/]+)\/textures\/(.+)$/);
    return m ? `${PH}/Models/jpg/1k/${m[1]}/${m[2]}` : url;
  });
}

export const ROOM = 5;
const HALF = ROOM / 2;
export const WALL_H = 2.7;
const WALL_T = 0.16;

export const PAL = {
  plaster: "#f2ede6",
  slab: "#e9e2d8",
  skirting: "#e4ddd2",
  white: "#f7f5f1",
  linen: "#ece5da",
  sand: "#d9ccb9",
  terracotta: "#b9654a",
  sage: "#9aa98a",
  charcoal: "#2f3033",
  oak: "#c49a6c",
  walnut: "#7a5638",
  glass: "#dfeef3",
  brass: "#b8955a",
};

/* ───────────── materials ───────────── */

function useWood(repeat = 1) {
  const t = useTexture({ map: tex("oak_veneer_01", "diff"), roughnessMap: tex("oak_veneer_01", "rough") });
  useLayoutEffect(() => {
    Object.values(t).forEach((x) => {
      x.wrapS = x.wrapT = THREE.RepeatWrapping;
      x.repeat.set(repeat, repeat);
      x.anisotropy = 8;
    });
    t.map.colorSpace = THREE.SRGBColorSpace;
  }, [t, repeat]);
  return t;
}
export function WoodMaterial({ repeat = 1, tint = "#ffffff" }: { repeat?: number; tint?: string }) {
  const t = useWood(repeat);
  return <meshStandardMaterial {...t} color={tint} roughness={0.75} />;
}

function useFabric() {
  const t = useTexture({ normalMap: tex("fabric_pattern_05", "nor_gl") });
  useLayoutEffect(() => {
    t.normalMap.wrapS = t.normalMap.wrapT = THREE.RepeatWrapping;
    t.normalMap.repeat.set(4, 4);
  }, [t]);
  return t;
}
export function FabricMaterial({ color }: { color: string }) {
  const t = useFabric();
  return <meshStandardMaterial color={color} normalMap={t.normalMap} normalScale={new THREE.Vector2(0.35, 0.35)} roughness={0.95} />;
}

function PlasterMaterial({ color = PAL.plaster }: { color?: string }) {
  const t = useTexture({ normalMap: tex("painted_plaster_wall", "nor_gl") });
  useLayoutEffect(() => {
    t.normalMap.wrapS = t.normalMap.wrapT = THREE.RepeatWrapping;
    t.normalMap.repeat.set(2, 1);
  }, [t]);
  return <meshStandardMaterial color={color} normalMap={t.normalMap} normalScale={new THREE.Vector2(0.25, 0.25)} roughness={0.96} />;
}

function FloorMaterial({ kind }: { kind: FloorKind }) {
  const id = kind === "concrete" ? "smooth_concrete_floor" : kind === "marble" ? "marble_01" : "laminate_floor_02";
  const maps = useTexture(
    kind === "parquet"
      ? { map: tex(id, "diff"), normalMap: tex(id, "nor_gl"), roughnessMap: tex(id, "rough") }
      : { map: tex(id, "diff") },
  ) as Record<string, THREE.Texture>;
  useLayoutEffect(() => {
    Object.values(maps).forEach((x) => {
      x.wrapS = x.wrapT = THREE.RepeatWrapping;
      x.repeat.set(kind === "parquet" ? 1.6 : 2, kind === "parquet" ? 1.6 : 2);
      x.anisotropy = 8;
    });
    maps.map!.colorSpace = THREE.SRGBColorSpace;
  }, [maps, kind]);
  return <meshStandardMaterial {...maps} color="#ffffff" roughness={kind === "marble" ? 0.25 : 0.7} />;
}

/* ───────────── architecture ───────────── */

export type FloorKind = "parquet" | "concrete" | "marble" | "grass";

export function Room({ floor = "parquet", walls = true, wallColor, children }: { floor?: FloorKind; walls?: boolean; wallColor?: string; children?: React.ReactNode }) {
  return (
    <group>
      {/* thick rounded base */}
      <RoundedBox args={[ROOM + 0.5, 0.42, ROOM + 0.5]} radius={0.2} smoothness={6} position={[0, -0.25, 0]} receiveShadow castShadow>
        <meshStandardMaterial color={PAL.slab} roughness={0.85} />
      </RoundedBox>
      {/* floor finish */}
      {floor === "grass" ? (
        <RoundedBox args={[ROOM + 0.4, 0.08, ROOM + 0.4]} radius={0.035} smoothness={3} position={[0, -0.02, 0]} receiveShadow>
          <meshStandardMaterial color="#9fbf7a" roughness={1} />
        </RoundedBox>
      ) : floor === "concrete" ? (
        <RoundedBox args={[ROOM + 0.4, 0.08, ROOM + 0.4]} radius={0.035} smoothness={3} position={[0, -0.02, 0]} receiveShadow>
          <meshStandardMaterial color="#d9d4cc" roughness={0.42} />
        </RoundedBox>
      ) : (
        <RoundedBox args={[ROOM + 0.4, 0.08, ROOM + 0.4]} radius={0.035} smoothness={3} position={[0, -0.02, 0]} receiveShadow>
          <FloorMaterial kind={floor} />
        </RoundedBox>
      )}
      {walls && (
        <>
          <mesh position={[0, WALL_H / 2, -HALF - WALL_T / 2]} castShadow receiveShadow>
            <boxGeometry args={[ROOM + WALL_T * 2, WALL_H, WALL_T]} />
            <PlasterMaterial color={wallColor} />
          </mesh>
          <mesh position={[-HALF - WALL_T / 2, WALL_H / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[WALL_T, WALL_H, ROOM]} />
            <PlasterMaterial color={wallColor} />
          </mesh>
          {/* skirting */}
          <mesh position={[0, 0.05, -HALF + 0.012]} receiveShadow>
            <boxGeometry args={[ROOM, 0.1, 0.025]} />
            <meshStandardMaterial color={PAL.skirting} roughness={0.6} />
          </mesh>
          <mesh position={[-HALF + 0.012, 0.05, 0]} receiveShadow>
            <boxGeometry args={[0.025, 0.1, ROOM]} />
            <meshStandardMaterial color={PAL.skirting} roughness={0.6} />
          </mesh>
        </>
      )}
      {children}
    </group>
  );
}

/** Daylit window set into a back (z) or left (x) wall. `at` is the position along the wall (−2.5…2.5). */
export function Window({ wall, at, w = 1.3, h = 1.5, y = 1.4 }: { wall: "back" | "left"; at: number; w?: number; h?: number; y?: number }) {
  const rot: [number, number, number] = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: [number, number, number] = wall === "back" ? [at, y, -HALF + 0.005] : [-HALF + 0.005, y, at];
  const f = 0.05;
  return (
    <group position={pos} rotation={rot}>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={PAL.glass} emissive="#eef7fb" emissiveIntensity={0.9} roughness={0.15} />
      </mesh>
      {/* frame + mullion */}
      {[
        [0, h / 2, w + f, f],
        [0, -h / 2, w + f, f],
        [-w / 2, 0, f, h],
        [w / 2, 0, f, h],
        [0, 0, f * 0.6, h],
      ].map(([x, yy, ww, hh], i) => (
        <mesh key={i} position={[x!, yy!, 0.035]} castShadow>
          <boxGeometry args={[ww!, hh!, 0.06]} />
          <meshStandardMaterial color={PAL.white} roughness={0.4} />
        </mesh>
      ))}
      {/* sill */}
      <mesh position={[0, -h / 2 - 0.03, 0.08]} castShadow>
        <boxGeometry args={[w + 0.16, 0.04, 0.16]} />
        <meshStandardMaterial color={PAL.white} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Framed artwork on a wall. */
export function Art({ wall, at, y = 1.5, w = 0.7, h = 0.9, colors = ["#c9744f", "#e8d8c3", "#7f8f72"] }: { wall: "back" | "left"; at: number; y?: number; w?: number; h?: number; colors?: string[] }) {
  const rot: [number, number, number] = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: [number, number, number] = wall === "back" ? [at, y, -HALF + 0.03] : [-HALF + 0.03, y, at];
  const texture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 320;
    const g = c.getContext("2d")!;
    g.fillStyle = colors[1]!;
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = colors[0]!;
    g.beginPath();
    g.arc(110, 140, 70, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = colors[2]!;
    g.fillRect(40, 210, 180, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [colors]);
  return (
    <group position={pos} rotation={rot}>
      <mesh castShadow>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.04]} />
        <meshStandardMaterial color={PAL.charcoal} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.021]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={texture} roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Rug({ x = 0, z = 0, w = 2.4, d = 1.7, color = PAL.linen, rot = 0 }: { x?: number; z?: number; w?: number; d?: number; color?: string; rot?: number }) {
  return (
    <RoundedBox args={[w, 0.02, d]} radius={0.008} smoothness={2} position={[x, 0.03, z]} rotation={[0, rot, 0]} receiveShadow>
      <FabricMaterial color={color} />
    </RoundedBox>
  );
}

/* ───────────── loaded models ───────────── */

/** A Poly Haven model, re-centred on its footprint with its base on the floor. */
export function Model({ id, x = 0, z = 0, y = 0, rot = 0, scale = 1, shadow = true }: { id: string; x?: number; z?: number; y?: number; rot?: number; scale?: number; shadow?: boolean }) {
  const { scene } = useGLTF(modelUrl(id));
  const obj = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = shadow;
        m.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(c);
    const centre = box.getCenter(new THREE.Vector3());
    const wrap = new THREE.Group();
    c.position.set(-centre.x, -box.min.y, -centre.z);
    wrap.add(c);
    return wrap;
  }, [scene, shadow]);
  return <primitive object={obj} position={[x, y, z]} rotation={[0, rot, 0]} scale={scale} />;
}

export const preloadModels = (ids: string[]) => ids.forEach((id) => useGLTF.preload(modelUrl(id)));

/* ───────────── procedural furniture ───────────── */

/** Double bed with upholstered headboard. Head against the back wall when rot = 0. */
export function Bed({ x = 0, z = 0, rot = 0, w = 1.6, l = 2.05, duvet = PAL.terracotta, head = PAL.sand }: { x?: number; z?: number; rot?: number; w?: number; l?: number; duvet?: string; head?: string }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[w + 0.08, 0.3, l + 0.04]} radius={0.04} smoothness={4} position={[0, 0.15, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <RoundedBox args={[w, 0.22, l - 0.06]} radius={0.07} smoothness={5} position={[0, 0.4, 0.02]} castShadow receiveShadow>
        <FabricMaterial color={PAL.white} />
      </RoundedBox>
      {/* duvet folded down the bottom two-thirds */}
      <RoundedBox args={[w + 0.05, 0.1, l * 0.66]} radius={0.05} smoothness={5} position={[0, 0.53, l * 0.17]} castShadow receiveShadow>
        <FabricMaterial color={duvet} />
      </RoundedBox>
      <RoundedBox args={[w + 0.06, 0.06, 0.22]} radius={0.03} smoothness={4} position={[0, 0.6, -l * 0.16 + 0.02]} castShadow>
        <FabricMaterial color={PAL.linen} />
      </RoundedBox>
      {[-w / 4, w / 4].map((px) => (
        <RoundedBox key={px} args={[w / 2 - 0.12, 0.15, 0.4]} radius={0.07} smoothness={6} position={[px, 0.6, -l / 2 + 0.3]} castShadow>
          <FabricMaterial color={PAL.white} />
        </RoundedBox>
      ))}
      <RoundedBox args={[w + 0.2, 1.05, 0.12]} radius={0.05} smoothness={5} position={[0, 0.62, -l / 2 - 0.06]} castShadow receiveShadow>
        <FabricMaterial color={head} />
      </RoundedBox>
    </group>
  );
}

/** Single bed (for shared rooms / PGs). */
export function SingleBed(props: { x?: number; z?: number; rot?: number; duvet?: string }) {
  return <Bed {...props} w={0.95} l={2} head={PAL.linen} />;
}

/** Fitted kitchen run along the back wall: base units, quartz top, hob, sink, upper cabinets. */
export function Kitchen({ x = 0, len = 2.8, uppers = true }: { x?: number; len?: number; uppers?: boolean }) {
  const z = -HALF + 0.32;
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[len, 0.86, 0.6]} radius={0.015} smoothness={2} position={[0, 0.43, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e4dc" roughness={0.55} />
      </RoundedBox>
      {/* door seams */}
      {Array.from({ length: Math.round(len / 0.6) - 1 }).map((_, i) => (
        <mesh key={i} position={[-len / 2 + (i + 1) * (len / Math.round(len / 0.6)), 0.43, 0.301]}>
          <planeGeometry args={[0.006, 0.8]} />
          <meshStandardMaterial color="#c9c2b6" />
        </mesh>
      ))}
      <mesh position={[0, 0.88, 0.01]} castShadow receiveShadow>
        <boxGeometry args={[len + 0.02, 0.04, 0.64]} />
        <meshStandardMaterial color="#f3f1ee" roughness={0.18} />
      </mesh>
      {/* hob */}
      <mesh position={[len / 2 - 0.55, 0.905, 0.02]}>
        <boxGeometry args={[0.58, 0.008, 0.5]} />
        <meshStandardMaterial color="#111" roughness={0.08} metalness={0.3} />
      </mesh>
      {/* sink */}
      <mesh position={[-len / 2 + 0.6, 0.901, 0.03]}>
        <boxGeometry args={[0.55, 0.006, 0.42]} />
        <meshStandardMaterial color="#c9ccd0" roughness={0.25} metalness={0.9} />
      </mesh>
      <mesh position={[-len / 2 + 0.6, 1.05, -0.22]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.3]} />
        <meshStandardMaterial color="#c9ccd0" roughness={0.2} metalness={1} />
      </mesh>
      {uppers && (
        <RoundedBox args={[len, 0.72, 0.36]} radius={0.015} smoothness={2} position={[0, 1.85, -0.12]} castShadow receiveShadow>
          <WoodMaterial />
        </RoundedBox>
      )}
    </group>
  );
}

/** Kitchen island with a quartz top. */
export function Island({ x = 0, z = 0, w = 1.8, d = 0.8 }: { x?: number; z?: number; w?: number; d?: number }) {
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[w, 0.88, d]} radius={0.02} smoothness={2} position={[0, 0.44, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.1, 0.04, d + 0.1]} />
        <meshStandardMaterial color="#f3f1ee" roughness={0.18} />
      </mesh>
    </group>
  );
}

/** Tall two-door wardrobe against the left wall (rot = π/2) or back wall (rot = 0). */
export function Wardrobe({ x = 0, z = 0, rot = 0, w = 1.4 }: { x?: number; z?: number; rot?: number; w?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[w, 2.2, 0.6]} radius={0.02} smoothness={2} position={[0, 1.1, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <mesh position={[0, 1.1, 0.301]}>
        <planeGeometry args={[0.008, 2.1]} />
        <meshStandardMaterial color="#5c4430" />
      </mesh>
      {[-0.06, 0.06].map((px) => (
        <mesh key={px} position={[px, 1.1, 0.32]} castShadow>
          <boxGeometry args={[0.02, 0.35, 0.03]} />
          <meshStandardMaterial color={PAL.brass} metalness={1} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

/** Desk: oak top on slim powder-coated legs, optional monitor. */
export function Desk({ x = 0, z = 0, rot = 0, w = 1.4, d = 0.7, monitor = true, laptop = false }: { x?: number; z?: number; rot?: number; w?: number; d?: number; monitor?: boolean; laptop?: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[w, 0.035, d]} radius={0.012} smoothness={2} position={[0, 0.74, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      {[
        [-w / 2 + 0.06, -d / 2 + 0.06],
        [w / 2 - 0.06, -d / 2 + 0.06],
        [-w / 2 + 0.06, d / 2 - 0.06],
        [w / 2 - 0.06, d / 2 - 0.06],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx!, 0.37, lz!]} castShadow>
          <boxGeometry args={[0.035, 0.74, 0.035]} />
          <meshStandardMaterial color={PAL.charcoal} roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      {monitor && <Monitor z={-d / 2 + 0.16} />}
      {laptop && <Model id="classic_laptop" z={0.05} scale={0.6} />}
    </group>
  );
}

export function Monitor({ x = 0, z = 0, y = 0.76 }: { x?: number; z?: number; y?: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.22, 0.02, 0.16]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.16, -0.03]} castShadow>
        <boxGeometry args={[0.04, 0.3, 0.03]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.3} metalness={0.5} />
      </mesh>
      <RoundedBox args={[0.62, 0.38, 0.025]} radius={0.01} smoothness={2} position={[0, 0.38, -0.01]} castShadow>
        <meshStandardMaterial color="#141416" roughness={0.25} metalness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.385, 0.004]}>
        <planeGeometry args={[0.58, 0.33]} />
        <meshStandardMaterial color="#9fb8c8" emissive="#c7dceb" emissiveIntensity={0.35} roughness={0.1} />
      </mesh>
    </group>
  );
}

/** Frameless glass partition with a slim black frame. */
export function Glass({ x = 0, z = 0, rot = 0, w = 2, h = 2.4 }: { x?: number; z?: number; rot?: number; w?: number; h?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, 0.02]} />
        <meshPhysicalMaterial color="#e7f2f6" transmission={0.92} thickness={0.02} roughness={0.04} ior={1.45} transparent opacity={0.55} />
      </mesh>
      {[0, h].map((py) => (
        <mesh key={py} position={[0, py, 0]} castShadow>
          <boxGeometry args={[w, 0.04, 0.05]} />
          <meshStandardMaterial color={PAL.charcoal} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/** Pendant light: cord rising out of frame, glowing bulb inside a shade model. */
export function Pendant({ x = 0, z = 0, y = 1.75 }: { x?: number; z?: number; y?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, (y + 3.6) / 2, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 3.6 - y]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, y, 0]} castShadow>
        <coneGeometry args={[0.22, 0.24, 32, 1, true]} />
        <meshStandardMaterial color={PAL.charcoal} roughness={0.5} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, y - 0.1, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#fff4d6" emissive="#ffd98a" emissiveIntensity={4} />
      </mesh>
      <pointLight position={[0, y - 0.2, 0]} intensity={1.2} distance={2.5} color="#ffd9a0" />
    </group>
  );
}

/** Low TV console + wall-mounted TV on the left wall. */
export function MediaWall({ z = 0 }: { z?: number }) {
  return (
    <group position={[-HALF + 0.3, 0, z]}>
      <RoundedBox args={[0.45, 0.45, 2]} radius={0.02} smoothness={2} position={[0, 0.225, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <RoundedBox args={[0.04, 0.72, 1.25]} radius={0.01} smoothness={2} position={[-0.18, 1.35, 0]} castShadow>
        <meshStandardMaterial color="#0d0d0f" roughness={0.15} metalness={0.4} />
      </RoundedBox>
    </group>
  );
}

/** Simple shelf with books & a vase on a wall. */
export function WallShelf({ wall, at, y = 1.55, w = 1.2 }: { wall: "back" | "left"; at: number; y?: number; w?: number }) {
  const rot: [number, number, number] = wall === "back" ? [0, 0, 0] : [0, Math.PI / 2, 0];
  const pos: [number, number, number] = wall === "back" ? [at, y, -HALF + 0.13] : [-HALF + 0.13, y, at];
  const books = [PAL.terracotta, PAL.sage, PAL.linen, PAL.charcoal, PAL.sand];
  return (
    <group position={pos} rotation={rot}>
      <RoundedBox args={[w, 0.04, 0.26]} radius={0.01} smoothness={2} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      {books.map((c, i) => (
        <mesh key={i} position={[-w / 2 + 0.12 + i * 0.06, 0.13, 0]} castShadow>
          <boxGeometry args={[0.045, 0.22 - (i % 2) * 0.04, 0.18]} />
          <meshStandardMaterial color={c} roughness={0.8} />
        </mesh>
      ))}
      <Model id="ceramic_vase_01" x={w / 2 - 0.2} y={0.02} scale={0.6} />
    </group>
  );
}

/* ───────────── modern procedural furniture (clean Scandinavian forms) ───────────── */

function Leg({ x, z, h, r = 0.022, color = PAL.walnut }: { x: number; z: number; h: number; r?: number; color?: string }) {
  return (
    <mesh position={[x, h / 2, z]} castShadow>
      <cylinderGeometry args={[r, r * 0.7, h, 12]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
}

/** Modern sofa: plinth on oak legs, plump seat & back cushions, soft rounded arms. Back faces −z at rot 0. */
export function Sofa({ x = 0, z = 0, rot = 0, w = 2.1, d = 0.92, color = "#d8cdbd", seats = 3, pillows = [PAL.terracotta, PAL.sage] }: { x?: number; z?: number; rot?: number; w?: number; d?: number; color?: string; seats?: number; pillows?: string[] }) {
  const arm = 0.16;
  const inner = w - arm * 2;
  const cw = inner / seats;
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[
        [-w / 2 + 0.08, -d / 2 + 0.08],
        [w / 2 - 0.08, -d / 2 + 0.08],
        [-w / 2 + 0.08, d / 2 - 0.08],
        [w / 2 - 0.08, d / 2 - 0.08],
      ].map(([lx, lz], i) => (
        <Leg key={i} x={lx!} z={lz!} h={0.1} />
      ))}
      <RoundedBox args={[w, 0.2, d]} radius={0.05} smoothness={4} position={[0, 0.2, 0]} castShadow receiveShadow>
        <FabricMaterial color={color} />
      </RoundedBox>
      {Array.from({ length: seats }).map((_, i) => (
        <group key={i}>
          <RoundedBox args={[cw - 0.02, 0.17, d - 0.26]} radius={0.07} smoothness={6} position={[-inner / 2 + cw * (i + 0.5), 0.385, 0.1]} castShadow receiveShadow>
            <FabricMaterial color={color} />
          </RoundedBox>
          <RoundedBox args={[cw - 0.03, 0.46, 0.2]} radius={0.09} smoothness={6} position={[-inner / 2 + cw * (i + 0.5), 0.56, -d / 2 + 0.16]} rotation={[-0.14, 0, 0]} castShadow receiveShadow>
            <FabricMaterial color={color} />
          </RoundedBox>
        </group>
      ))}
      {[-1, 1].map((sgn) => (
        <RoundedBox key={sgn} args={[arm, 0.34, d]} radius={0.07} smoothness={6} position={[sgn * (w / 2 - arm / 2), 0.43, 0]} castShadow receiveShadow>
          <FabricMaterial color={color} />
        </RoundedBox>
      ))}
      {pillows.map((c, i) => (
        <RoundedBox key={i} args={[0.42, 0.4, 0.13]} radius={0.06} smoothness={6} position={[(i === 0 ? -1 : 1) * (inner / 2 - 0.3), 0.66, -d / 2 + 0.33]} rotation={[-0.25, (i === 0 ? 1 : -1) * 0.18, (i === 0 ? 1 : -1) * 0.08]} castShadow>
          <FabricMaterial color={c} />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Lounge armchair in the same family as Sofa. */
export function Armchair({ x = 0, z = 0, rot = 0, color = PAL.sage }: { x?: number; z?: number; rot?: number; color?: string }) {
  return <Sofa x={x} z={z} rot={rot} w={0.95} d={0.88} seats={1} color={color} pillows={[]} />;
}

/** Oak dining / meeting table on tapered legs. */
export function Table({ x = 0, z = 0, rot = 0, w = 1.8, d = 0.95, h = 0.75, round = false }: { x?: number; z?: number; rot?: number; w?: number; d?: number; h?: number; round?: boolean }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {round ? (
        <>
          <mesh position={[0, h - 0.02, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[w / 2, w / 2, 0.04, 64]} />
            <WoodMaterial />
          </mesh>
          <mesh position={[0, (h - 0.04) / 2, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.22, h - 0.04, 24]} />
            <WoodMaterial />
          </mesh>
        </>
      ) : (
        <>
          <RoundedBox args={[w, 0.045, d]} radius={0.015} smoothness={2} position={[0, h - 0.0225, 0]} castShadow receiveShadow>
            <WoodMaterial />
          </RoundedBox>
          {[
            [-w / 2 + 0.12, -d / 2 + 0.1],
            [w / 2 - 0.12, -d / 2 + 0.1],
            [-w / 2 + 0.12, d / 2 - 0.1],
            [w / 2 - 0.12, d / 2 - 0.1],
          ].map(([lx, lz], i) => (
            <Leg key={i} x={lx!} z={lz!} h={h - 0.045} r={0.03} color="#b58a5e" />
          ))}
        </>
      )}
    </group>
  );
}

/** Upholstered dining chair: oak frame, fabric seat, curved timber back. Faces +z at rot 0 (back toward −z). */
export function Chair({ x = 0, z = 0, rot = 0, seat = PAL.linen }: { x?: number; z?: number; rot?: number; seat?: string }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[
        [-0.19, -0.18],
        [0.19, -0.18],
        [-0.19, 0.18],
        [0.19, 0.18],
      ].map(([lx, lz], i) => (
        <Leg key={i} x={lx!} z={lz!} h={0.45} r={0.016} color="#b58a5e" />
      ))}
      <RoundedBox args={[0.46, 0.07, 0.44]} radius={0.03} smoothness={4} position={[0, 0.48, 0]} castShadow receiveShadow>
        <FabricMaterial color={seat} />
      </RoundedBox>
      {[-0.19, 0.19].map((px) => (
        <mesh key={px} position={[px, 0.68, -0.2]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.4, 10]} />
          <meshStandardMaterial color="#b58a5e" roughness={0.55} />
        </mesh>
      ))}
      <RoundedBox args={[0.46, 0.14, 0.035]} radius={0.015} smoothness={3} position={[0, 0.84, -0.205]} castShadow>
        <WoodMaterial />
      </RoundedBox>
    </group>
  );
}

/** Ergonomic office task chair: 5-star base, gas lift, cushioned seat & mesh back. Faces +z at rot 0. */
export function TaskChair({ x = 0, z = 0, rot = 0, color = PAL.charcoal }: { x?: number; z?: number; rot?: number; color?: string }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i}>
            <mesh position={[Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15]} rotation={[0, a, 0]} castShadow>
              <boxGeometry args={[0.03, 0.03, 0.3]} />
              <meshStandardMaterial color="#1e1e20" metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[Math.sin(a) * 0.29, 0.03, Math.cos(a) * 0.29]} castShadow>
              <sphereGeometry args={[0.028, 12, 12]} />
              <meshStandardMaterial color="#111" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.36, 12]} />
        <meshStandardMaterial color="#9a9ca0" metalness={0.9} roughness={0.25} />
      </mesh>
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.035} smoothness={4} position={[0, 0.46, 0.02]} castShadow receiveShadow>
        <FabricMaterial color={color} />
      </RoundedBox>
      <mesh position={[0, 0.62, -0.22]} castShadow>
        <boxGeometry args={[0.04, 0.3, 0.03]} />
        <meshStandardMaterial color="#1e1e20" metalness={0.6} roughness={0.35} />
      </mesh>
      <RoundedBox args={[0.46, 0.5, 0.05]} radius={0.04} smoothness={4} position={[0, 0.88, -0.25]} rotation={[0.12, 0, 0]} castShadow>
        <FabricMaterial color={color} />
      </RoundedBox>
    </group>
  );
}

/** Low oak coffee table with a rounded top. */
export function CoffeeTable({ x = 0, z = 0, rot = 0, w = 1.1, d = 0.6, round = false }: { x?: number; z?: number; rot?: number; w?: number; d?: number; round?: boolean }) {
  return <Table x={x} z={z} rot={rot} w={w} d={d} h={0.4} round={round} />;
}


/* ───────────── background preloading ───────────── */
export const MODEL_IDS = [
  "potted_plant_01", "potted_plant_02", "side_table_01", "ceramic_vase_01", "coffee_table_round_01", "modern_coffee_table_01",
  "modern_coffee_table_02", "mid_century_lounge_chair", "Shelf_01", "wooden_display_shelves_01", "desk_lamp_arm_01",
  "projector_screen", "outdoor_table_chair_set_01", "planter_box_01", "wicker_basket_01", "classic_laptop",
];
export const TEXTURE_URLS = [
  tex("laminate_floor_02", "diff"), tex("laminate_floor_02", "nor_gl"), tex("laminate_floor_02", "rough"),
  tex("oak_veneer_01", "diff"), tex("oak_veneer_01", "rough"), tex("fabric_pattern_05", "nor_gl"), tex("painted_plaster_wall", "nor_gl"),
];
/** Warm the browser + three.js caches so the explore section renders instantly when scrolled to. */
export function preloadAll() {
  TEXTURE_URLS.forEach((u) => useTexture.preload(u));
  MODEL_IDS.forEach((id) => useGLTF.preload(modelUrl(id)));
  fetch(HDRI).catch(() => {});
}
