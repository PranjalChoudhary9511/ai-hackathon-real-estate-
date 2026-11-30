"use client";

import dynamic from "next/dynamic";
import type { Scene3DKey } from "@/components/landing/iso3d/scenes";

const BakeRunner = dynamic(() => import("@/components/landing/iso3d/baker").then((m) => m.BakeRunner), { ssr: false });

const ALL: Scene3DKey[] = [
  "studio", "twobhk", "family", "villa", "privateroom", "shared", "coliving", "flatmates",
  "hotdesk", "cabin", "meeting", "events", "studio_shoot", "listflat", "listoffice", "verify", "visits",
];

export function BakeClient({ scene, samples }: { scene: string; samples: number }) {
  const scenes = scene ? (scene.split(",") as Scene3DKey[]) : ALL;
  return <BakeRunner scenes={scenes} samples={samples} />;
}
