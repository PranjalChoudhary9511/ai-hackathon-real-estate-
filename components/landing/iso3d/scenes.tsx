"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { Armchair, Art, Bed, Chair, CoffeeTable, Desk, FabricMaterial, Glass, Island, Kitchen, Model, Monitor, PAL, Pendant, Room, Rug, SingleBed, Sofa, Table, TaskChair, WallShelf, Wardrobe, Window, WoodMaterial } from "./kit";

const PI = Math.PI;

/* ── small extras ── */

function Tripod360({ x = 0, z = 0 }: { x?: number; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      {[0, (2 * PI) / 3, (4 * PI) / 3].map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.14, 0.32, Math.sin(a) * 0.14]} rotation={[Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.7]} />
          <meshStandardMaterial color="#1b1b1d" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.6]} />
        <meshStandardMaterial color="#1b1b1d" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.32, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.12, 8, 24]} />
        <meshStandardMaterial color="#121214" roughness={0.2} metalness={0.3} />
      </mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 1.36, s * 0.052]} rotation={[PI / 2, 0, 0]}>
          <circleGeometry args={[0.035, 32]} />
          <meshStandardMaterial color="#5b7fa0" roughness={0.05} metalness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 0.035, 0]} rotation={[-PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.12, 96]} />
        <meshStandardMaterial color={PAL.terracotta} emissive={PAL.terracotta} emissiveIntensity={0.6} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function Calendar({ at, y = 1.5 }: { at: number; y?: number }) {
  const t = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 280;
    c.height = 240;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fbfaf7";
    g.fillRect(0, 0, 280, 240);
    g.fillStyle = "#2f3033";
    g.fillRect(0, 0, 280, 42);
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 7; k++) {
        g.fillStyle = r === 1 && k === 3 ? "#b9654a" : r === 2 && k === 5 ? "#2e6b52" : "#e7e1d8";
        g.fillRect(14 + k * 37, 60 + r * 43, 30, 34);
      }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }, []);
  return (
    <group position={[at, y, -2.47]}>
      <mesh castShadow>
        <boxGeometry args={[0.86, 0.74, 0.02]} />
        <meshStandardMaterial color="#e8e2d8" />
      </mesh>
      <mesh position={[0, 0, 0.011]}>
        <planeGeometry args={[0.82, 0.7]} />
        <meshStandardMaterial map={t} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Sunbed({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[0.7, 0.22, 1.9]} radius={0.03} smoothness={2} position={[0, 0.11, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <RoundedBox args={[0.66, 0.1, 1.3]} radius={0.05} smoothness={4} position={[0, 0.27, 0.28]} castShadow>
        <FabricMaterial color={PAL.white} />
      </RoundedBox>
      <RoundedBox args={[0.66, 0.1, 0.62]} radius={0.05} smoothness={4} position={[0, 0.42, -0.62]} rotation={[0.55, 0, 0]} castShadow>
        <FabricMaterial color={PAL.white} />
      </RoundedBox>
    </group>
  );
}

function Parasol({ x = 0, z = 0 }: { x?: number; z?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.3]} />
        <meshStandardMaterial color={PAL.walnut} />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <coneGeometry args={[0.95, 0.32, 48, 1, true]} />
        <meshStandardMaterial color="#efe6d6" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Softbox({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.02, 1.6]} />
        <meshStandardMaterial color="#1b1b1d" metalness={0.6} roughness={0.4} />
      </mesh>
      <RoundedBox args={[0.7, 0.9, 0.35]} radius={0.03} smoothness={2} position={[0, 1.7, 0]} castShadow>
        <meshStandardMaterial color="#1b1b1d" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0, 1.7, 0.18]}>
        <planeGeometry args={[0.62, 0.82]} />
        <meshStandardMaterial color="#ffffff" emissive="#fffaf0" emissiveIntensity={2.2} />
      </mesh>
    </group>
  );
}

function Mic({ x = 0, z = 0 }: { x?: number; z?: number }) {
  return (
    <group position={[x, 0.76, z]}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.24]} />
        <meshStandardMaterial color="#222" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <capsuleGeometry args={[0.03, 0.08, 6, 16]} />
        <meshStandardMaterial color="#2a2a2c" metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

function Door({ at }: { at: number }) {
  return (
    <group position={[at, 0, -2.47]}>
      <mesh position={[0, 1.08, 0]} castShadow>
        <boxGeometry args={[1.05, 2.16, 0.06]} />
        <meshStandardMaterial color={PAL.white} roughness={0.4} />
      </mesh>
      <RoundedBox args={[0.92, 2.06, 0.06]} radius={0.01} smoothness={2} position={[0, 1.04, 0.04]} castShadow>
        <WoodMaterial tint="#d9b48a" />
      </RoundedBox>
      <mesh position={[0.34, 1.05, 0.09]} castShadow>
        <boxGeometry args={[0.03, 0.32, 0.03]} />
        <meshStandardMaterial color={PAL.brass} metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}

function Stage({ w = 3.8, d = 1.3 }: { w?: number; d?: number }) {
  return (
    <RoundedBox args={[w, 0.25, d]} radius={0.03} smoothness={2} position={[0, 0.125, -2.5 + d / 2 + 0.02]} castShadow receiveShadow>
      <WoodMaterial />
    </RoundedBox>
  );
}

function Plant({ x, z, big = true, rot = 0 }: { x: number; z: number; big?: boolean; rot?: number }) {
  return <Model id={big ? "potted_plant_01" : "potted_plant_02"} x={x} z={z} rot={rot} />;
}

function Mug({ x, z, y = 0.5, c = PAL.white }: { x: number; z: number; y?: number; c?: string }) {
  return (
    <mesh position={[x, y + 0.05, z]} castShadow>
      <cylinderGeometry args={[0.045, 0.04, 0.1, 24]} />
      <meshStandardMaterial color={c} roughness={0.35} />
    </mesh>
  );
}


function Pouf({ x = 0, z = 0, rot = 0, color = PAL.terracotta }: { x?: number; z?: number; rot?: number; color?: string }) {
  return (
    <mesh position={[x, 0.21, z]} rotation={[0, rot, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.34, 0.42, 40]} />
      <FabricMaterial color={color} />
    </mesh>
  );
}

function Console({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[1.4, 0.04, 0.4]} radius={0.012} smoothness={2} position={[0, 0.8, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      <RoundedBox args={[1.3, 0.03, 0.34]} radius={0.01} smoothness={2} position={[0, 0.25, 0]} castShadow receiveShadow>
        <WoodMaterial />
      </RoundedBox>
      {[-0.66, 0.66].map((lx) => (
        <mesh key={lx} position={[lx, 0.4, 0]} castShadow>
          <boxGeometry args={[0.04, 0.8, 0.36]} />
          <meshStandardMaterial color={PAL.charcoal} roughness={0.45} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Bench({ x = 0, z = 0, rot = 0 }: { x?: number; z?: number; rot?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <RoundedBox args={[1.3, 0.12, 0.42]} radius={0.04} smoothness={4} position={[0, 0.47, 0]} castShadow receiveShadow>
        <FabricMaterial color={PAL.sand} />
      </RoundedBox>
      <RoundedBox args={[1.32, 0.04, 0.44]} radius={0.01} smoothness={2} position={[0, 0.4, 0]} castShadow>
        <WoodMaterial />
      </RoundedBox>
      {[-0.6, 0.6].map((lx) => (
        <mesh key={lx} position={[lx, 0.19, 0]} castShadow>
          <boxGeometry args={[0.05, 0.38, 0.38]} />
          <meshStandardMaterial color={PAL.walnut} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

/* ───────────── scenes ───────────── */

function Studio() {
  return (
    <Room>
      <Window wall="back" at={-1.25} w={1.2} />
      <Art wall="left" at={-1.15} w={0.6} h={0.8} />
      <Kitchen x={1.05} len={2.6} />
      <Bed x={-1.38} z={1.15} rot={PI / 2} duvet={PAL.terracotta} />
      <Model id="side_table_01" x={-2.15} z={-0.25} rot={PI / 2} />
      <Model id="ceramic_vase_01" x={-2.15} z={-0.25} y={0.55} scale={0.7} />
      <Rug x={0.95} z={1.2} w={2.3} d={1.9} color={PAL.linen} />
      <Sofa x={0.95} z={0.45} w={1.95} />
      <Model id="modern_coffee_table_01" x={0.95} z={1.55} rot={PI / 2} />
      <Mug x={0.8} z={1.5} y={0.39} c={PAL.terracotta} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.1} z={2.05} big={false} />
      <Pendant x={0.95} z={1.45} />
    </Room>
  );
}

function TwoBhk() {
  return (
    <Room>
      <Window wall="back" at={-1.0} w={1.3} />
      <Window wall="left" at={-0.6} w={1.1} />
      <Rug x={-0.95} z={-1.05} w={2.5} d={1.7} color={PAL.sand} />
      <Sofa x={-1.0} z={-2.02} w={2.2} color="#d9cfc1" />
      <Model id="coffee_table_round_01" x={-1.0} z={-0.95} scale={0.68} />
      <Armchair x={0.45} z={-1.05} rot={-PI / 2 - 0.3} color={PAL.terracotta} />
      <Table x={1.35} z={0.6} rot={PI / 2} w={1.6} d={0.9} />
      {[0.15, 1.0].map((cz) => (
        <group key={cz}>
          <Chair x={0.75} z={cz} rot={PI / 2} seat={PAL.sand} />
          <Chair x={1.95} z={cz} rot={-PI / 2} seat={PAL.sand} />
        </group>
      ))}
      <Pendant x={1.35} z={0.6} />
      <Bed x={-1.4} z={1.45} rot={PI / 2} duvet={PAL.sage} w={1.5} l={1.95} />
      <Model id="side_table_01" x={-2.15} z={0.2} rot={PI / 2} />
      <Plant x={1.9} z={-2.05} />
      <Plant x={2.15} z={2.1} big={false} />
    </Room>
  );
}

function Family() {
  return (
    <Room>
      <Window wall="left" at={1.2} w={1.4} />
      <Art wall="back" at={1.35} w={0.9} h={0.7} colors={["#2e6b52", "#efe6d8", "#c9744f"]} />
      <WallShelf wall="back" at={-0.4} y={1.6} w={1.4} />
      <Rug x={-0.6} z={-0.9} w={3.2} d={2.4} color={PAL.linen} />
      <Sofa x={-0.6} z={-2.0} w={2.45} />
      <Armchair x={-1.95} z={-0.35} rot={PI / 2} />
      <Model id="modern_coffee_table_02" x={-0.6} z={-0.75} scale={0.9} />
      <Pouf x={0.55} z={-0.2} rot={-PI / 4} />
      <Table x={0.95} z={1.35} rot={PI / 2} />
      {[0.8, 1.9].map((cz) => (
        <group key={cz}>
          <Chair x={0.25} z={cz} rot={PI / 2} />
          <Chair x={1.65} z={cz} rot={-PI / 2} />
        </group>
      ))}
      <Pendant x={0.95} z={0.95} />
      <Pendant x={0.95} z={1.75} />
      <Model id="wicker_basket_01" x={-1.6} z={1.7} scale={1.6} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.15} z={-2.1} big={false} />
    </Room>
  );
}

function Villa() {
  return (
    <Room floor="grass" walls={false}>
      {/* timber deck */}
      <RoundedBox args={[5.2, 0.08, 1.6]} radius={0.02} smoothness={2} position={[0, 0.06, -1.75]} receiveShadow castShadow>
        <WoodMaterial repeat={2} />
      </RoundedBox>
      {/* house corner with glass sliders */}
      <mesh position={[0, 1.4, -2.62]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 2.8, 0.16]} />
        <meshStandardMaterial color={PAL.plaster} roughness={0.95} />
      </mesh>
      <Glass x={-0.6} z={-2.5} w={2.6} h={2.2} />
      <mesh position={[-0.6, 1.1, -2.535]}>
        <planeGeometry args={[2.6, 2.2]} />
        <meshStandardMaterial color="#c9d8de" emissive="#dfeef3" emissiveIntensity={0.4} />
      </mesh>
      {/* pool with stone coping */}
      <RoundedBox args={[3.3, 0.14, 2.2]} radius={0.06} smoothness={3} position={[0.4, 0.07, 0.85]} receiveShadow>
        <meshStandardMaterial color="#efe9df" roughness={0.8} />
      </RoundedBox>
      <mesh position={[0.4, 0.15, 0.85]} rotation={[-PI / 2, 0, 0]}>
        <planeGeometry args={[2.95, 1.85]} />
        <meshPhysicalMaterial color="#5fb7d4" roughness={0.04} metalness={0.05} clearcoat={1} clearcoatRoughness={0.02} emissive="#2f8fb3" emissiveIntensity={0.25} />
      </mesh>
      <Sunbed x={1.5} z={-1.75} rot={PI / 2} />
      <Sunbed x={-1.1} z={-1.75} rot={PI / 2} />
      <Parasol x={0.2} z={-1.7} />
      <Model id="outdoor_table_chair_set_01" x={-1.75} z={1.4} />
      <Plant x={-2.2} z={-0.6} />
      <Plant x={2.15} z={2.1} />
      <Plant x={2.2} z={-0.6} big={false} />
      <Model id="planter_box_01" x={-2.05} z={0.2} rot={PI / 2} />
    </Room>
  );
}

function PrivateRoom() {
  return (
    <Room>
      <Window wall="left" at={1.55} w={1.1} />
      <Art wall="left" at={-1.95} y={1.55} w={0.45} h={0.6} />
      <Bed x={-1.38} z={-0.2} rot={PI / 2} duvet={PAL.terracotta} />
      <Model id="side_table_01" x={-2.15} z={-1.55} rot={PI / 2} />
      <Wardrobe x={1.55} z={-2.18} w={1.6} />
      <Desk x={0.0} z={-2.12} w={1.3} d={0.6} />
      <TaskChair x={0.0} z={-1.45} rot={PI} />
      <Rug x={0.3} z={1.0} w={2.0} d={1.5} color={PAL.sand} />
      <Model id="mid_century_lounge_chair" x={0.8} z={1.35} rot={-PI / 4} scale={0.9} />
      <Plant x={2.1} z={2.05} big={false} />
      <Plant x={-2.05} z={2.0} />
    </Room>
  );
}

function SharedRoom() {
  return (
    <Room>
      <Window wall="back" at={1.45} w={1.2} />
      <SingleBed x={-1.7} z={-1.4} duvet={PAL.sage} />
      <SingleBed x={-0.1} z={-1.4} duvet={PAL.terracotta} />
      <Model id="side_table_01" x={-0.9} z={-2.2} />
      <Desk x={-2.17} z={1.0} rot={PI / 2} w={1.2} d={0.6} monitor={false} laptop />
      <TaskChair x={-1.55} z={1.0} rot={-PI / 2} />
      <Wardrobe x={1.55} z={-2.18} w={1.2} />
      <Rug x={0.4} z={0.95} w={1.8} d={1.4} color={PAL.linen} />
      <Pouf x={0.5} z={1.0} />
      <Plant x={2.1} z={2.05} big={false} />
    </Room>
  );
}

function CoLiving() {
  return (
    <Room>
      <Window wall="left" at={-0.9} w={1.4} />
      <Kitchen x={0.85} len={3.1} />
      <Island x={0.85} z={-0.95} w={2.0} d={0.8} />
      {[0.2, 0.85, 1.5].map((bx) => (
        <Model key={bx} id="bar_chair_round_01" x={bx} z={-0.25} rot={PI} />
      ))}
      <Pendant x={0.45} z={-0.95} />
      <Pendant x={1.25} z={-0.95} />
      <Rug x={-0.9} z={1.15} w={2.6} d={2.0} color={PAL.sand} />
      <Sofa x={-2.05} z={1.15} rot={PI / 2} w={1.95} />
      <Model id="coffee_table_round_01" x={-0.85} z={1.2} scale={0.7} />
      <Model id="mid_century_lounge_chair" x={0.55} z={1.6} rot={-PI / 2 - 0.4} scale={0.9} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.15} z={2.1} big={false} />
    </Room>
  );
}

function Flatmates() {
  return (
    <Room>
      <Window wall="back" at={-0.6} w={1.6} />
      <Window wall="left" at={0.4} w={1.4} />
      <Rug x={0.15} z={0.3} w={3.0} d={2.6} color={PAL.linen} />
      <Armchair x={-0.9} z={0.0} rot={PI / 2 - 0.35} />
      <Armchair x={1.25} z={0.55} rot={-PI / 2 - 0.35} />
      <Model id="coffee_table_round_01" x={0.2} z={0.3} scale={0.75} />
      <Mug x={0.05} z={0.25} y={0.37} c={PAL.terracotta} />
      <Mug x={0.35} z={0.4} y={0.37} c={PAL.sage} />
      <Model id="Shelf_01" x={1.4} z={-2.35} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.1} z={2.05} big={false} />
      <Pendant x={0.2} z={0.3} y={1.9} />
    </Room>
  );
}

function HotDesk() {
  return (
    <Room floor="concrete">
      <Window wall="back" at={-1.2} w={1.6} />
      <Window wall="back" at={1.2} w={1.6} />
      <Window wall="left" at={0.6} w={1.6} />
      {[-1.15, 0.85].map((rz) => (
        <group key={rz}>
          <Desk x={0.35} z={rz} w={3.6} d={0.8} monitor={false} />
          {[-0.95, 0.0, 0.95, 1.85].map((mx) => (
            <group key={mx}>
              <Monitor x={mx - 0.05} z={rz - 0.22} />
              <TaskChair x={mx - 0.05} z={rz + 0.65} rot={PI} />
            </group>
          ))}
        </group>
      ))}
      <Plant x={-2.05} z={-2.05} />
      <Plant x={-2.1} z={2.05} />
      <Plant x={2.15} z={2.1} big={false} />
      <Pendant x={-0.3} z={-1.15} y={1.95} />
      <Pendant x={1.1} z={0.85} y={1.95} />
    </Room>
  );
}

function Cabin() {
  return (
    <Room>
      <Window wall="back" at={-1.3} w={1.3} />
      <Glass x={-1.05} z={0.35} w={2.9} />
      <Glass x={0.4} z={-1.05} rot={PI / 2} w={2.9} />
      <Desk x={-1.25} z={-1.85} w={1.6} d={0.75} />
      <Armchair x={-1.25} z={-1.05} rot={PI} />
      <Model id="Shelf_01" x={-2.35} z={-0.45} rot={PI / 2} />
      <Model id="potted_plant_02" x={-0.2} z={-2.05} />
      <Desk x={1.45} z={0.2} rot={-PI / 2} w={1.3} d={0.7} />
      <TaskChair x={0.85} z={0.2} rot={PI / 2} />
      <Desk x={0.2} z={1.6} w={1.3} d={0.7} />
      <TaskChair x={0.2} z={2.2} rot={PI} />
      <Plant x={2.15} z={2.1} />
      <Plant x={-2.05} z={2.05} big={false} />
    </Room>
  );
}

function Meeting() {
  return (
    <Room>
      <Window wall="left" at={0.3} w={2.2} h={1.6} />
      <RoundedBox args={[2.1, 1.2, 0.05]} radius={0.015} smoothness={2} position={[0.4, 1.45, -2.46]} castShadow>
        <meshStandardMaterial color="#0f0f11" roughness={0.12} metalness={0.4} />
      </RoundedBox>
      <group position={[0.35, 0, 0.1]}>
        <RoundedBox args={[1.3, 0.05, 3.2]} radius={0.02} smoothness={2} position={[0, 0.75, 0]} castShadow receiveShadow>
          <WoodMaterial />
        </RoundedBox>
        {[-0.9, 0.9].map((lz) => (
          <mesh key={lz} position={[0, 0.37, lz]} castShadow>
            <boxGeometry args={[0.5, 0.74, 0.08]} />
            <meshStandardMaterial color={PAL.charcoal} roughness={0.4} metalness={0.4} />
          </mesh>
        ))}
        {[-1.1, -0.35, 0.4, 1.15].map((cz) => (
          <group key={cz}>
            <TaskChair x={-0.95} z={cz} rot={PI / 2} />
            <TaskChair x={0.95} z={cz} rot={-PI / 2} />
          </group>
        ))}
      </group>
      <Pendant x={0.35} z={-0.6} y={1.85} />
      <Pendant x={0.35} z={0.8} y={1.85} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.15} z={2.1} big={false} />
    </Room>
  );
}

function Events() {
  return (
    <Room floor="concrete">
      <Stage />
      <Model id="projector_screen" x={-0.2} z={-2.0} y={0.25} scale={1.25} />
      <RoundedBox args={[0.5, 1.05, 0.4]} radius={0.02} smoothness={2} position={[1.2, 0.77, -1.95]} castShadow>
        <WoodMaterial />
      </RoundedBox>
      {[-0.4, 0.5, 1.4, 2.2].map((rz) =>
        [-1.6, -0.9, -0.2, 0.5, 1.2, 1.9].map((cx) => <Model key={`${rz}${cx}`} id="dining_chair_02" x={cx} z={rz} rot={PI} />),
      )}
      <Window wall="left" at={0.8} w={1.8} />
      <Plant x={-2.05} z={-2.05} />
      <Plant x={2.15} z={-2.1} />
    </Room>
  );
}

function ShootStudio() {
  return (
    <Room>
      {/* seamless paper cove */}
      <mesh position={[-0.6, 1.4, -2.47]} receiveShadow>
        <planeGeometry args={[2.6, 2.4]} />
        <meshStandardMaterial color="#fbfaf7" roughness={0.95} />
      </mesh>
      <mesh position={[-0.6, 0.6, -1.87]} rotation={[0, 0, PI / 2]} receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 2.6, 32, 1, true, PI, PI / 2]} />
        <meshStandardMaterial color="#fbfaf7" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.6, 0.012, -0.8]} rotation={[-PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.6, 2.2]} />
        <meshStandardMaterial color="#fbfaf7" roughness={0.95} />
      </mesh>
      <Model id="mid_century_lounge_chair" x={-0.6} z={-1.0} scale={0.9} />
      <Softbox x={-1.95} z={0.3} rot={PI * 0.8} />
      <Softbox x={0.75} z={0.3} rot={-PI * 0.8} />
      <Tripod360 x={-0.6} z={1.05} />
      {/* podcast corner */}
      <Desk x={1.65} z={-1.6} rot={-PI / 2} w={1.4} d={0.8} monitor={false} />
      <Mic x={1.55} z={-2.05} />
      <Mic x={1.55} z={-1.15} />
      <TaskChair x={2.25} z={-1.6} rot={-PI / 2} />
      {[-0.4, 0.4].map((pz) => (
        <RoundedBox key={pz} args={[0.06, 0.6, 0.6]} radius={0.02} smoothness={2} position={[-2.46, 1.6, 1.3 + pz * 1.6]} castShadow>
          <FabricMaterial color={PAL.sage} />
        </RoundedBox>
      ))}
      <Plant x={2.15} z={2.1} big={false} />
    </Room>
  );
}

function ListFlat() {
  return (
    <Room>
      <Window wall="back" at={-0.9} w={1.5} />
      <Art wall="left" at={-1.0} />
      <Rug x={-0.5} z={-0.3} w={2.8} d={2.3} color={PAL.linen} />
      <Sofa x={-0.6} z={-1.9} w={2.45} />
      <Model id="modern_coffee_table_02" x={-0.6} z={-0.6} scale={0.85} />
      <Armchair x={-1.95} z={0.35} rot={PI / 2} />
      <Tripod360 x={0.9} z={1.15} />
      <Console x={-2.25} z={1.7} rot={PI / 2} />
      <Plant x={2.15} z={-2.1} />
      <Plant x={-2.05} z={-2.1} big={false} />
      <Pendant x={-0.6} z={-0.6} />
    </Room>
  );
}

function ListOffice() {
  return (
    <Room floor="concrete">
      <Window wall="back" at={0.9} w={2.0} />
      <Desk x={-1.35} z={-1.9} w={1.6} d={0.75} />
      <TaskChair x={-1.35} z={-1.2} rot={PI} />
      <Desk x={-2.05} z={0.4} rot={PI / 2} w={1.6} d={0.75} />
      <TaskChair x={-1.4} z={0.4} rot={-PI / 2} />
      <Table x={1.0} z={-0.7} round w={1.15} />
      {[0, PI / 2, PI, -PI / 2].map((a) => (
        <Model key={a} id="dining_chair_02" x={1.0 + Math.sin(a) * 0.8} z={-0.7 + Math.cos(a) * 0.8} rot={a + PI} />
      ))}
      <Tripod360 x={0.6} z={1.45} />
      <Plant x={-2.05} z={2.05} />
      <Plant x={2.15} z={2.1} big={false} />
    </Room>
  );
}

function Verify() {
  return (
    <Room>
      <Window wall="left" at={0.9} w={1.4} />
      <Art wall="back" at={-1.3} y={1.6} w={0.55} h={0.4} colors={["#2e6b52", "#fbfaf7", "#e8a317"]} />
      <WallShelf wall="back" at={0.6} y={1.7} w={1.4} />
      <Desk x={-0.4} z={-1.8} w={1.8} d={0.8} monitor={false} laptop />
      <mesh position={[-1.0, 0.765, -1.75]} rotation={[-PI / 2, 0, 0.15]} castShadow>
        <planeGeometry args={[0.3, 0.4]} />
        <meshStandardMaterial color="#fbfaf7" roughness={0.9} />
      </mesh>
      <Model id="desk_lamp_arm_01" x={0.3} z={-2.0} y={0.76} />
      <Armchair x={-0.4} z={-0.95} rot={PI} />
      <Model id="wooden_display_shelves_01" x={-2.3} z={-0.6} rot={PI / 2} />
      <Rug x={-0.3} z={0.9} w={2.2} d={1.7} color={PAL.sand} />
      <Model id="mid_century_lounge_chair" x={0.6} z={1.2} rot={-PI * 0.7} scale={0.9} />
      <Plant x={2.15} z={-2.1} />
      <Plant x={-2.05} z={2.05} big={false} />
    </Room>
  );
}

function Visits() {
  return (
    <Room>
      <Door at={0.7} />
      <Calendar at={-1.2} y={1.55} />
      <Art wall="left" at={0.9} w={0.6} h={0.8} />
      <Rug x={0.7} z={-1.6} w={1.6} d={0.9} color={PAL.terracotta} />
      <Console x={-2.25} z={0.4} rot={PI / 2} />
      <Model id="ceramic_vase_01" x={-2.25} z={0.2} y={0.82} scale={0.9} />
      <Bench x={-1.2} z={-2.15} />
      <Pouf x={1.0} z={0.8} />
      <Armchair x={-0.3} z={1.0} rot={PI / 4} />
      <Plant x={2.15} z={-2.05} />
      <Plant x={-2.05} z={2.05} big={false} />
      <Pendant x={0.5} z={-0.6} />
    </Room>
  );
}

export const SCENES3D = {
  studio: Studio,
  twobhk: TwoBhk,
  family: Family,
  villa: Villa,
  privateroom: PrivateRoom,
  shared: SharedRoom,
  coliving: CoLiving,
  flatmates: Flatmates,
  hotdesk: HotDesk,
  cabin: Cabin,
  meeting: Meeting,
  events: Events,
  studio_shoot: ShootStudio,
  listflat: ListFlat,
  listoffice: ListOffice,
  verify: Verify,
  visits: Visits,
} as const;

export type Scene3DKey = keyof typeof SCENES3D;
