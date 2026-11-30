import type { FloorRoom, TourScene, TourLink } from "@/lib/types";
import { pano, panoThumb, PANOS } from "@/lib/seed/media";

type T = Omit<FloorRoom, "area_sqft" | "scene_id">;

/** Floor-plan templates on a 100 × H grid. Sellers pick one and rename rooms. */
export const FLOORPLAN_TEMPLATES: Record<string, { label: string; height: number; rooms: T[] }> = {
  studio: {
    label: "Studio / 1RK",
    height: 60,
    rooms: [
      { id: "living", name: "Living + bed", kind: "living", x: 0, y: 0, w: 65, h: 60 },
      { id: "kitchen", name: "Kitchenette", kind: "kitchen", x: 65, y: 0, w: 35, h: 30 },
      { id: "bath1", name: "Bathroom", kind: "bathroom", x: 65, y: 30, w: 35, h: 30 },
    ],
  },
  "1bhk": {
    label: "1 BHK",
    height: 70,
    rooms: [
      { id: "living", name: "Living room", kind: "living", x: 0, y: 0, w: 50, h: 42 },
      { id: "kitchen", name: "Kitchen", kind: "kitchen", x: 50, y: 0, w: 28, h: 28 },
      { id: "bath1", name: "Bathroom", kind: "bathroom", x: 78, y: 0, w: 22, h: 28 },
      { id: "bed1", name: "Bedroom", kind: "bedroom", x: 50, y: 28, w: 50, h: 42 },
      { id: "balcony", name: "Balcony", kind: "balcony", x: 0, y: 42, w: 50, h: 28 },
    ],
  },
  "2bhk": {
    label: "2 BHK",
    height: 72,
    rooms: [
      { id: "living", name: "Living & dining", kind: "living", x: 0, y: 0, w: 44, h: 46 },
      { id: "kitchen", name: "Kitchen", kind: "kitchen", x: 44, y: 0, w: 26, h: 26 },
      { id: "bath1", name: "Common bath", kind: "bathroom", x: 70, y: 0, w: 15, h: 26 },
      { id: "bath2", name: "Master bath", kind: "bathroom", x: 85, y: 0, w: 15, h: 26 },
      { id: "bed1", name: "Bedroom 2", kind: "bedroom", x: 44, y: 26, w: 28, h: 46 },
      { id: "bed2", name: "Master bedroom", kind: "bedroom", x: 72, y: 26, w: 28, h: 46 },
      { id: "balcony", name: "Balcony", kind: "balcony", x: 0, y: 46, w: 44, h: 26 },
    ],
  },
  "3bhk": {
    label: "3 BHK",
    height: 82,
    rooms: [
      { id: "living", name: "Living room", kind: "living", x: 0, y: 0, w: 40, h: 46 },
      { id: "kitchen", name: "Kitchen", kind: "kitchen", x: 40, y: 0, w: 22, h: 26 },
      { id: "utility", name: "Utility", kind: "utility", x: 62, y: 0, w: 10, h: 26 },
      { id: "bath1", name: "Common bath", kind: "bathroom", x: 72, y: 0, w: 14, h: 26 },
      { id: "bath2", name: "Bath 2", kind: "bathroom", x: 86, y: 0, w: 14, h: 26 },
      { id: "bed1", name: "Bedroom 2", kind: "bedroom", x: 40, y: 26, w: 30, h: 30 },
      { id: "bed2", name: "Master bedroom", kind: "bedroom", x: 70, y: 26, w: 30, h: 30 },
      { id: "bed3", name: "Bedroom 3", kind: "bedroom", x: 40, y: 56, w: 30, h: 26 },
      { id: "bath3", name: "Master bath", kind: "bathroom", x: 70, y: 56, w: 15, h: 26 },
      { id: "dining", name: "Dining", kind: "dining", x: 85, y: 56, w: 15, h: 26 },
      { id: "balcony", name: "Balcony", kind: "balcony", x: 0, y: 46, w: 40, h: 36 },
    ],
  },
  "4bhk": {
    label: "4 BHK / Villa",
    height: 90,
    rooms: [
      { id: "foyer", name: "Foyer", kind: "foyer", x: 0, y: 0, w: 20, h: 24 },
      { id: "living", name: "Living room", kind: "living", x: 20, y: 0, w: 40, h: 40 },
      { id: "kitchen", name: "Kitchen", kind: "kitchen", x: 60, y: 0, w: 24, h: 24 },
      { id: "bath1", name: "Powder room", kind: "bathroom", x: 84, y: 0, w: 16, h: 24 },
      { id: "dining", name: "Dining", kind: "dining", x: 0, y: 24, w: 20, h: 26 },
      { id: "bed1", name: "Master bedroom", kind: "bedroom", x: 60, y: 24, w: 40, h: 32 },
      { id: "bed2", name: "Bedroom 2", kind: "bedroom", x: 0, y: 50, w: 30, h: 40 },
      { id: "bath2", name: "Bath 2", kind: "bathroom", x: 30, y: 50, w: 14, h: 20 },
      { id: "bed3", name: "Bedroom 3", kind: "bedroom", x: 44, y: 56, w: 28, h: 34 },
      { id: "bed4", name: "Bedroom 4", kind: "bedroom", x: 72, y: 56, w: 28, h: 34 },
      { id: "balcony", name: "Deck", kind: "balcony", x: 20, y: 40, w: 40, h: 16 },
      { id: "bath3", name: "Bath 3", kind: "bathroom", x: 30, y: 70, w: 14, h: 20 },
    ],
  },
  office: {
    label: "Office floor",
    height: 70,
    rooms: [
      { id: "reception", name: "Reception", kind: "lobby", x: 0, y: 0, w: 28, h: 28 },
      { id: "desks", name: "Open desks", kind: "office", x: 28, y: 0, w: 72, h: 46 },
      { id: "meeting", name: "Boardroom", kind: "meeting", x: 0, y: 28, w: 28, h: 42 },
      { id: "cabin", name: "Manager cabin", kind: "office", x: 28, y: 46, w: 24, h: 24 },
      { id: "cafe", name: "Pantry & café", kind: "dining", x: 52, y: 46, w: 30, h: 24 },
      { id: "bath1", name: "Washrooms", kind: "bathroom", x: 82, y: 46, w: 18, h: 24 },
    ],
  },
  coliving: {
    label: "Co-living suite",
    height: 70,
    rooms: [
      { id: "living", name: "Common lounge", kind: "living", x: 0, y: 0, w: 46, h: 40 },
      { id: "kitchen", name: "Shared kitchen", kind: "kitchen", x: 46, y: 0, w: 30, h: 28 },
      { id: "bath1", name: "Bath", kind: "bathroom", x: 76, y: 0, w: 24, h: 28 },
      { id: "bed1", name: "Private room A", kind: "bedroom", x: 46, y: 28, w: 27, h: 42 },
      { id: "bed2", name: "Private room B", kind: "bedroom", x: 73, y: 28, w: 27, h: 42 },
      { id: "balcony", name: "Balcony", kind: "balcony", x: 0, y: 40, w: 46, h: 30 },
    ],
  },
};

export function templateFor(category: string, bhk: number) {
  if (category === "office" || category === "coworking" || category === "retail") return "office";
  if (category === "pg" || category === "coliving") return "coliving";
  if (bhk <= 0) return "studio";
  if (bhk === 1) return "1bhk";
  if (bhk === 2) return "2bhk";
  if (bhk === 3) return "3bhk";
  return "4bhk";
}

const KIND_TO_PANO: Record<string, string> = {
  living: "living",
  bedroom: "bedroom",
  kitchen: "kitchen",
  bathroom: "bathroom",
  balcony: "balcony",
  dining: "dining",
  utility: "kitchen",
  office: "office",
  meeting: "meeting",
  lobby: "reception",
  foyer: "lobby",
};

/** Build floor-plan rooms + matching 360 scenes for a property from a template. */
export function buildPlanAndTour(opts: {
  propertyId: string;
  template: string;
  areaSqft: number;
  pick: <X>(arr: readonly X[]) => X;
  uuid: () => string;
  amenities?: string[]; // extra scenes: gym, pool, lobby, yoga, cafe
  capturedAt?: string;
}) {
  const tpl = FLOORPLAN_TEMPLATES[opts.template] ?? FLOORPLAN_TEMPLATES["2bhk"]!;
  const totalGrid = tpl.rooms.reduce((s, r) => s + r.w * r.h, 0);
  const scenes: TourScene[] = [];
  const rooms: FloorRoom[] = tpl.rooms.map((r) => {
    const panoKey = KIND_TO_PANO[r.kind] ?? "living";
    const name = opts.pick(PANOS[panoKey] ?? PANOS.living!);
    const sceneId = opts.uuid();
    scenes.push({
      id: sceneId,
      property_id: opts.propertyId,
      room: r.name,
      pano_url: pano(name),
      thumb_url: panoThumb(name),
      initial_yaw: 0,
      links: [],
      captured_at: opts.capturedAt ?? null,
      sort: scenes.length,
    });
    return { ...r, area_sqft: Math.round((r.w * r.h * opts.areaSqft) / totalGrid), scene_id: sceneId };
  });
  for (const a of opts.amenities ?? []) {
    const name = opts.pick(PANOS[a] ?? PANOS.lobby!);
    scenes.push({
      id: opts.uuid(),
      property_id: opts.propertyId,
      room: AMENITY_LABEL[a] ?? a,
      pano_url: pano(name),
      thumb_url: panoThumb(name),
      initial_yaw: 0,
      links: [],
      captured_at: opts.capturedAt ?? null,
      sort: scenes.length,
    });
  }
  linkScenes(scenes);
  return { plan: { property_id: opts.propertyId, width: 100, height: tpl.height, rooms }, scenes };
}

export const AMENITY_LABEL: Record<string, string> = {
  gym: "Gym",
  pool: "Swimming pool",
  lobby: "Lobby",
  yoga: "Yoga deck",
  cafe: "Café",
  parking: "Parking",
};

/** Hub-and-spoke links: first scene links to all; each links back + to its neighbour. */
export function linkScenes(scenes: TourScene[]) {
  if (scenes.length < 2) return scenes;
  const hub = scenes[0]!;
  const n = scenes.length - 1;
  hub.links = scenes.slice(1).map((s, i): TourLink => ({ to: s.id, yaw: (-Math.PI * 0.75) + (i * (Math.PI * 1.5)) / Math.max(1, n - 1), pitch: -0.15 }));
  scenes.slice(1).forEach((s, i) => {
    const links: TourLink[] = [{ to: hub.id, yaw: Math.PI, pitch: -0.15 }];
    const next = scenes[i + 2];
    if (next) links.push({ to: next.id, yaw: Math.PI / 2, pitch: -0.1 });
    const prev = i > 0 ? scenes[i] : undefined;
    if (prev) links.push({ to: prev.id, yaw: -Math.PI / 2, pitch: -0.1 });
    s.links = links;
  });
  return scenes;
}
