import { H, T, W, type Prim } from "./engine";

/* ── palette (warm, Bangalore-laterite accents) ── */
const C = {
  wall: "#f3ede4",
  wood: "#b88a5c",
  woodDark: "#8f6640",
  white: "#fbf9f5",
  linen: "#e9dfd1",
  sofa: "#d9cbb7",
  sage: "#9bab8a",
  terra: "#c2562f",
  ink: "#33343a",
  glass: "#cfe2ea",
  rug: "#e4d5c1",
  rug2: "#d6c3ab",
  marigold: "#e8a317",
  blue: "#7fb8cf",
  sky: "#a9d2e3",
};

type Side = "n" | "e" | "s" | "w";

/* ── structure ── */
const walls = (c = C.wall): Prim[] => [
  { k: "box", x: 0, y: 0, w: W, d: T, h: H, c },
  { k: "box", x: W - T, y: 0, w: T, d: W, h: H, c },
];
const winN = (x: number, w = 46, z = 34, h = 40): Prim[] => [
  { k: "box", x: x - 2, y: T, z: z - 2, w: w + 4, d: 1.4, h: h + 4, c: C.white },
  { k: "box", x, y: T + 0.6, z, w, d: 1.4, h, c: C.glass, top: C.sky },
  { k: "box", x: x + w / 2 - 1, y: T + 1, z, w: 2, d: 1.4, h, c: C.white },
];
const winE = (y: number, d = 46, z = 34, h = 40): Prim[] => [
  { k: "box", x: W - T - 1.4, y: y - 2, z: z - 2, w: 1.4, d: d + 4, h: h + 4, c: C.white },
  { k: "box", x: W - T - 2, y, z, w: 1.4, d, h, c: C.glass, top: C.sky },
  { k: "box", x: W - T - 2.4, y: y + d / 2 - 1, z, w: 1.4, d: 2, h, c: C.white },
];
const artN = (x: number, w: number, z: number, h: number, c: string): Prim => ({ k: "box", x, y: T, z, w, d: 1.6, h, c });
const artE = (y: number, d: number, z: number, h: number, c: string): Prim => ({ k: "box", x: W - T - 1.6, y, z, w: 1.6, d, h, c });
const rug = (x: number, y: number, w: number, d: number, c = C.rug, r = 6): Prim => ({ k: "plate", x, y, w, d, c, r });
const shelfN = (x: number, w: number, z: number): Prim[] => [
  { k: "box", x, y: T, z, w, d: 9, h: 2.5, c: C.wood },
  { k: "box", x: x + 4, y: T + 1, z: z + 2.5, w: 5, d: 7, h: 11, c: C.terra },
  { k: "box", x: x + 10, y: T + 1, z: z + 2.5, w: 4, d: 7, h: 9, c: C.sage },
  { k: "box", x: x + 15, y: T + 1, z: z + 2.5, w: 4, d: 7, h: 12, c: C.linen },
  { k: "box", x: x + w - 12, y: T + 1, z: z + 2.5, w: 8, d: 7, h: 7, c: C.white },
];
const pendant = (x: number, y: number, z = 64): Prim[] => [
  { k: "box", x, y, z: z + 4, w: 0.8, d: 0.8, h: H - z - 4, c: C.ink },
  { k: "orb", x, y, z, s: 9, c: "#ffe2a8", glow: true },
];
const lamp = (x: number, y: number): Prim[] => [
  { k: "box", x: x - 3, y: y - 3, w: 6, d: 6, h: 1.5, c: C.ink },
  { k: "box", x: x - 0.6, y: y - 0.6, w: 1.2, d: 1.2, h: 38, c: C.ink },
  { k: "orb", x, y, z: 40, s: 11, c: "#ffe7b8", glow: true },
];

/* ── furniture ── */
function bed(x: number, y: number, w: number, d: number, head: Side = "n", blanket = C.terra): Prim[] {
  const out: Prim[] = [{ k: "box", x, y, w, d, h: 8, c: C.wood }, { k: "box", x: x + 2, y: y + 2, z: 8, w: w - 4, d: d - 4, h: 6, c: C.white }];
  if (head === "n") {
    out.push({ k: "box", x, y: y - 3, w, d: 4, h: 26, c: C.woodDark });
    out.push({ k: "box", x: x + 2, y: y + d * 0.42, z: 14, w: w - 4, d: d * 0.55, h: 1.6, c: blanket });
    out.push({ k: "box", x: x + 5, y: y + 4, z: 14, w: w / 2 - 7, d: 9, h: 4, c: C.linen }, { k: "box", x: x + w / 2 + 2, y: y + 4, z: 14, w: w / 2 - 7, d: 9, h: 4, c: C.linen });
  } else {
    out.push({ k: "box", x: x + w - 1, y, w: 4, d, h: 26, c: C.woodDark });
    out.push({ k: "box", x: x + 2, y: y + 2, z: 14, w: w * 0.55, d: d - 4, h: 1.6, c: blanket });
    out.push({ k: "box", x: x + w - 13, y: y + 5, z: 14, w: 9, d: d / 2 - 7, h: 4, c: C.linen }, { k: "box", x: x + w - 13, y: y + d / 2 + 2, z: 14, w: 9, d: d / 2 - 7, h: 4, c: C.linen });
  }
  return out;
}
function sofa(x: number, y: number, w: number, d: number, back: Side = "n", c = C.sofa): Prim[] {
  const out: Prim[] = [{ k: "box", x, y, w, d, h: 11, c }];
  if (back === "n") out.push({ k: "box", x, y, w, d: 6, h: 24, c }, { k: "box", x, y, w: 6, d, h: 17, c }, { k: "box", x: x + w - 6, y, w: 6, d, h: 17, c });
  if (back === "e") out.push({ k: "box", x: x + w - 6, y, w: 6, d, h: 24, c }, { k: "box", x, y, w, d: 6, h: 17, c }, { k: "box", x, y: y + d - 6, w, d: 6, h: 17, c });
  out.push({ k: "box", x: x + w / 2 - 6, y: y + d / 2 - 3, z: 11, w: 10, d: 8, h: 5, c: C.terra });
  return out;
}
function table(x: number, y: number, w: number, d: number, h = 20, c = C.wood): Prim[] {
  return [
    { k: "box", x: x + w / 2 - 3, y: y + d / 2 - 3, w: 6, d: 6, h: h - 3, c: C.woodDark },
    { k: "box", x, y, z: h - 3, w, d, h: 3, c },
  ];
}
function chair(x: number, y: number, back: Side = "n", c = C.ink): Prim[] {
  const out: Prim[] = [{ k: "box", x: x + 4, y: y + 4, w: 3, d: 3, h: 9, c: C.woodDark }, { k: "box", x, y, z: 9, w: 11, d: 11, h: 2.5, c }];
  if (back === "n") out.push({ k: "box", x, y, z: 9, w: 11, d: 2, h: 15, c });
  if (back === "s") out.push({ k: "box", x, y: y + 9, z: 9, w: 11, d: 2, h: 15, c });
  if (back === "e") out.push({ k: "box", x: x + 9, y, z: 9, w: 2, d: 11, h: 15, c });
  if (back === "w") out.push({ k: "box", x, y, z: 9, w: 2, d: 11, h: 15, c });
  return out;
}
function desk(x: number, y: number, w = 34, d = 18, monitor = true): Prim[] {
  const out = [...table(x, y, w, d, 20, C.white)];
  if (monitor) out.push({ k: "box", x: x + w / 2 - 8, y: y + 2, z: 20, w: 16, d: 2, h: 11, c: C.ink }, { k: "box", x: x + w / 2 - 5, y: y + 8, z: 20, w: 10, d: 4, h: 0.8, c: "#bcbcbc" });
  return out;
}
function counterN(x: number, w: number): Prim[] {
  return [
    { k: "box", x, y: T, w, d: 16, h: 22, c: C.white, top: "#d7d2ca" },
    { k: "box", x, y: T, z: 48, w, d: 11, h: 16, c: C.wood },
    { k: "box", x: x + 6, y: T + 3, z: 22, w: 10, d: 8, h: 2, c: C.ink },
    { k: "box", x: x + w - 18, y: T + 4, z: 22, w: 12, d: 8, h: 1, c: "#b8c7cf" },
  ];
}
function wardrobeE(y: number, d = 40): Prim[] {
  return [
    { k: "box", x: W - T - 16, y, w: 16, d, h: 62, c: C.wood },
    { k: "box", x: W - T - 17, y: y + d / 2 - 0.5, z: 26, w: 1, d: 1, h: 12, c: C.ink },
  ];
}
const tvE = (y: number): Prim[] => [
  { k: "box", x: W - T - 2, y, z: 34, w: 2, d: 44, h: 24, c: C.ink },
  { k: "box", x: W - T - 16, y: y - 4, w: 16, d: 52, h: 12, c: C.wood },
];
const glassN = (x: number, y: number, w: number): Prim => ({ k: "box", x, y, w, d: 1.5, h: 56, c: "#bcd9e6", o: 0.55 });
const glassE = (x: number, y: number, d: number): Prim => ({ k: "box", x, y, w: 1.5, d, h: 56, c: "#bcd9e6", o: 0.55 });

/* ── scenes ── */
export const SCENES: Record<string, Prim[]> = {
  /* Rent a home */
  studio: [
    ...walls(),
    ...winN(26),
    artE(120, 26, 46, 20, C.terra),
    rug(28, 82, 82, 70),
    ...bed(118, 112, 60, 70, "e"),
    ...sofa(26, 60, 70, 26, "n"),
    ...table(46, 104, 30, 22, 9, C.wood),
    ...counterN(108, 72),
    { k: "plant", x: 12, y: 160, s: 1.3 },
    ...lamp(100, 172),
  ],
  twobhk: [
    ...walls(),
    ...winN(18, 40),
    ...winE(110, 40),
    rug(16, 70, 92, 80, C.rug2),
    ...sofa(18, 46, 80, 24, "n"),
    ...table(40, 92, 36, 24, 9),
    ...table(126, 40, 44, 30, 20, C.wood),
    ...chair(122, 74, "s"),
    ...chair(150, 74, "s"),
    ...chair(132, 26, "n"),
    ...pendant(148, 55),
    ...bed(120, 132, 52, 56, "e", C.sage),
    { k: "plant", x: 92, y: 18, s: 1.2 },
    { k: "plant", x: 14, y: 170, s: 1.4 },
  ],
  family: [
    ...walls(),
    ...winN(108, 52),
    artN(30, 40, 44, 26, C.sage),
    artE(40, 30, 46, 22, C.marigold),
    rug(14, 64, 96, 96),
    { k: "box", x: 14, y: 40, w: 90, d: 24, h: 11, c: C.sofa },
    { k: "box", x: 14, y: 40, w: 90, d: 7, h: 24, c: C.sofa },
    { k: "box", x: 14, y: 40, w: 24, d: 70, h: 11, c: C.sofa },
    { k: "box", x: 14, y: 40, w: 7, d: 70, h: 24, c: C.sofa },
    ...table(48, 84, 40, 26, 9),
    ...tvE(100),
    ...table(110, 60, 54, 30, 20),
    ...chair(112, 94, "s", C.wood),
    ...chair(132, 94, "s", C.wood),
    ...chair(152, 94, "s", C.wood),
    ...pendant(137, 75),
    { k: "box", x: 30, y: 150, w: 26, d: 26, h: 8, c: C.marigold },
    { k: "box", x: 34, y: 154, z: 8, w: 18, d: 18, h: 8, c: C.blue },
    { k: "plant", x: 176, y: 174, s: 1.5 },
    { k: "plant", x: 90, y: 160, s: 1.1 },
  ],
  villa: [
    { k: "box", x: 0, y: 0, w: W, d: T, h: 52, c: C.wall },
    { k: "box", x: W - T, y: 0, w: T, d: 90, h: 52, c: C.wall },
    { k: "plate", x: 0, y: 0, w: W, d: W, c: "#c9d8a8", r: 22 },
    { k: "box", x: 20, y: 70, w: 110, d: 70, h: 1, c: "#5aa6c4", top: "#7fc7de" },
    { k: "plate", x: 14, y: 64, w: 122, d: 82, c: "#e9e2d6", r: 4, o: 1 },
    { k: "box", x: 20, y: 70, w: 110, d: 70, h: 1.2, c: "#5aa6c4", top: "#8fd0e4" },
    { k: "box", x: 140, y: 20, w: 50, d: 70, h: 2, c: "#d8c3a3" },
    { k: "box", x: 148, y: 30, z: 2, w: 14, d: 34, h: 6, c: C.white },
    { k: "box", x: 168, y: 30, z: 2, w: 14, d: 34, h: 6, c: C.white },
    { k: "box", x: 148, y: 30, z: 8, w: 14, d: 8, h: 6, c: C.white },
    { k: "box", x: 168, y: 30, z: 8, w: 14, d: 8, h: 6, c: C.white },
    ...table(156, 112, 26, 26, 14, C.white),
    { k: "orb", x: 169, y: 125, z: 40, s: 30, c: C.terra },
    { k: "box", x: 168, y: 124, w: 2, d: 2, h: 40, c: C.ink },
    { k: "plant", x: 20, y: 20, s: 1.8 },
    { k: "plant", x: 60, y: 18, s: 1.4 },
    { k: "plant", x: 100, y: 22, s: 1.6 },
    { k: "plant", x: 20, y: 162, s: 1.5, c: "#5d8e47" },
    { k: "plant", x: 176, y: 170, s: 1.7, c: "#5d8e47" },
  ],

  /* Rooms & co-living */
  privateroom: [
    ...walls(),
    ...winN(110, 44),
    ...shelfN(22, 50, 52),
    ...bed(22, 40, 56, 76, "n", C.terra),
    ...wardrobeE(24, 44),
    ...desk(118, 120, 44, 22),
    ...chair(134, 146, "s"),
    rug(30, 130, 60, 44, C.rug2),
    { k: "plant", x: 92, y: 20, s: 1.2 },
    ...lamp(170, 176),
  ],
  shared: [
    ...walls(),
    ...winN(84, 34),
    ...bed(16, 34, 50, 74, "n", C.sage),
    ...bed(134, 34, 50, 74, "n", C.terra),
    { k: "box", x: 78, y: 40, w: 22, d: 20, h: 18, c: C.wood },
    ...lamp(89, 50),
    ...desk(22, 150, 40, 20, false),
    ...desk(130, 150, 40, 20, false),
    { k: "box", x: 36, y: 160, z: 20, w: 14, d: 10, h: 1.2, c: C.ink },
    { k: "box", x: 144, y: 160, z: 20, w: 14, d: 10, h: 1.2, c: C.ink },
    rug(70, 100, 60, 44, C.rug),
    { k: "plant", x: 100, y: 176, s: 1.2 },
  ],
  coliving: [
    ...walls(),
    ...winN(18, 50),
    ...counterN(100, 82),
    { k: "box", x: 104, y: 70, w: 70, d: 22, h: 22, c: C.wood, top: C.white },
    ...[112, 132, 152].flatMap((x) => [{ k: "box", x, y: 98, w: 2, d: 2, h: 18, c: C.ink } as Prim, { k: "box", x: x - 4, y: 94, z: 18, w: 10, d: 10, h: 3, c: C.terra } as Prim]),
    ...pendant(120, 80),
    ...pendant(156, 80),
    rug(14, 96, 86, 84, C.rug2),
    ...sofa(16, 100, 70, 24, "n", C.sage),
    ...table(36, 140, 32, 20, 9),
    ...chair(80, 150, "e", C.sofa),
    { k: "plant", x: 76, y: 20, s: 1.4 },
    { k: "plant", x: 176, y: 172, s: 1.3 },
  ],
  flatmates: [
    ...walls(),
    ...winN(30, 52),
    ...winE(60, 52),
    rug(36, 54, 120, 110, C.rug),
    ...sofa(40, 58, 48, 30, "n", C.terra),
    ...sofa(112, 58, 48, 30, "n", C.sage),
    ...table(78, 112, 44, 30, 10),
    { k: "box", x: 88, y: 120, z: 10, w: 6, d: 6, h: 6, c: C.white },
    { k: "box", x: 104, y: 122, z: 10, w: 6, d: 6, h: 6, c: C.white },
    { k: "orb", x: 100, y: 100, z: 66, s: 16, c: C.terra, glow: false },
    { k: "plant", x: 16, y: 170, s: 1.5 },
    { k: "plant", x: 172, y: 172, s: 1.5 },
    ...lamp(24, 40),
  ],

  /* Workspaces */
  hotdesk: [
    ...walls(),
    ...winN(16, 54),
    ...winN(108, 54),
    ...[48, 108].flatMap((y) => [
      ...table(18, y, 140, 30, 20, C.white),
      ...[22, 58, 94, 130].flatMap((x) => [{ k: "box", x: x + 8, y: y + 3, z: 20, w: 14, d: 2, h: 10, c: C.ink } as Prim, ...chair(x + 9, y - 13, "n", C.sage)]),
    ]),
    { k: "plant", x: 176, y: 24, s: 1.4 },
    { k: "plant", x: 176, y: 160, s: 1.6 },
    { k: "plant", x: 16, y: 170, s: 1.3 },
    ...pendant(60, 80),
    ...pendant(120, 80),
  ],
  cabin: [
    ...walls(),
    ...winN(50, 70),
    glassN(16, 120, 150),
    glassE(166, 16, 104),
    { k: "box", x: 16, y: 120, w: 2, d: 2, h: 56, c: C.ink },
    ...desk(52, 46, 70, 30),
    ...chair(80, 30, "n", C.ink),
    ...chair(64, 84, "s", C.sofa),
    ...chair(96, 84, "s", C.sofa),
    ...shelfN(140, 40, 46),
    { k: "plant", x: 22, y: 22, s: 1.4 },
    ...desk(30, 150, 40, 22),
    ...desk(110, 150, 40, 22),
    { k: "plant", x: 176, y: 176, s: 1.3 },
  ],
  meeting: [
    ...walls(),
    { k: "box", x: 60, y: T, z: 26, w: 80, d: 2, h: 42, c: C.ink, top: "#4a4b52" },
    ...table(40, 70, 120, 46, 20, C.wood),
    ...[48, 72, 96, 120, 140].flatMap((x) => [...chair(x, 54, "n", C.terra), ...chair(x, 120, "s", C.terra)]),
    ...winE(60, 70, 30, 44),
    ...pendant(70, 92),
    ...pendant(130, 92),
    { k: "plant", x: 16, y: 20, s: 1.5 },
    { k: "plant", x: 16, y: 170, s: 1.5 },
  ],
  events: [
    ...walls(),
    { k: "box", x: 40, y: T, z: 24, w: 110, d: 2, h: 50, c: C.white, top: "#e9eef2" },
    { k: "box", x: 30, y: T, w: 130, d: 26, h: 8, c: C.wood },
    { k: "box", x: 90, y: 12, z: 8, w: 8, d: 6, h: 22, c: C.ink },
    ...[56, 80, 104, 128, 152].flatMap((y) => [22, 42, 62, 82, 102, 122, 142].flatMap((x) => chair(x, y, "s", C.sofa).slice(1))),
    { k: "plant", x: 176, y: 22, s: 1.6 },
    { k: "plant", x: 176, y: 176, s: 1.3 },
    ...pendant(60, 100),
    ...pendant(120, 100),
  ],
  studio_shoot: [
    ...walls(),
    { k: "box", x: 30, y: T, w: 100, d: 2, h: 80, c: C.white },
    { k: "plate", x: 30, y: T, w: 100, d: 80, c: C.white, r: 0 },
    ...chair(66, 50, "n", C.terra),
    ...[40, 130].flatMap((x) => [
      { k: "box", x, y: 120, w: 1.6, d: 1.6, h: 48, c: C.ink } as Prim,
      { k: "box", x: x - 9, y: 112, z: 44, w: 20, d: 10, h: 20, c: C.white } as Prim,
      { k: "orb", x: x + 1, y: 124, z: 54, s: 10, c: "#fff3cf", glow: true } as Prim,
    ]),
    { k: "box", x: 90, y: 150, w: 1.6, d: 1.6, h: 30, c: C.ink },
    { k: "box", x: 84, y: 146, z: 30, w: 14, d: 9, h: 9, c: C.ink },
    { k: "box", x: 140, y: 40, w: 46, d: 46, h: 2, c: C.sage },
    ...table(150, 52, 26, 22, 18, C.wood),
    { k: "box", x: 160, y: 58, z: 18, w: 3, d: 3, h: 10, c: C.ink },
    { k: "plant", x: 176, y: 176, s: 1.4 },
  ],

  /* For owners */
  listflat: [
    ...walls(),
    ...winN(22, 50),
    artE(40, 30, 46, 24, C.terra),
    rug(20, 76, 100, 80),
    ...sofa(24, 56, 80, 24, "n"),
    ...table(46, 100, 36, 24, 9),
    // 360 camera on a tripod, capturing the room
    { k: "box", x: 140, y: 140, w: 1.6, d: 1.6, h: 40, c: C.ink },
    { k: "orb", x: 141, y: 141, z: 46, s: 12, c: "#1f2024" },
    { k: "orb", x: 141, y: 141, z: 46, s: 5, c: C.terra, glow: true },
    { k: "plate", x: 116, y: 116, w: 50, d: 50, c: "rgba(194,86,47,.14)", r: 25 },
    { k: "plant", x: 170, y: 30, s: 1.5 },
    ...lamp(16, 176),
  ],
  listoffice: [
    ...walls(),
    ...winN(100, 70),
    ...desk(20, 40, 60, 26),
    ...chair(42, 24, "n"),
    ...desk(20, 110, 60, 26),
    ...chair(42, 94, "n"),
    ...table(110, 90, 60, 40, 20, C.wood),
    ...chair(118, 76, "n", C.terra),
    ...chair(150, 76, "n", C.terra),
    ...chair(118, 132, "s", C.terra),
    ...chair(150, 132, "s", C.terra),
    { k: "box", x: 164, y: 164, w: 1.6, d: 1.6, h: 40, c: C.ink },
    { k: "orb", x: 165, y: 165, z: 46, s: 12, c: "#1f2024" },
    { k: "orb", x: 165, y: 165, z: 46, s: 5, c: C.terra, glow: true },
    { k: "plant", x: 16, y: 170, s: 1.5 },
  ],
  verify: [
    ...walls(),
    ...winE(30, 50),
    ...shelfN(20, 60, 54),
    ...desk(40, 70, 80, 36, false),
    { k: "box", x: 54, y: 78, z: 20, w: 22, d: 16, h: 1.2, c: C.white },
    { k: "box", x: 58, y: 82, z: 21, w: 14, d: 2, h: 0.6, c: C.ink },
    { k: "box", x: 58, y: 86, z: 21, w: 10, d: 2, h: 0.6, c: C.ink },
    { k: "box", x: 86, y: 76, z: 20, w: 20, d: 14, h: 2, c: C.ink },
    ...chair(72, 110, "s", C.terra),
    // shield badge
    { k: "orb", x: 150, y: 140, z: 40, s: 34, c: "#2e6b52" },
    { k: "orb", x: 150, y: 140, z: 40, s: 14, c: "#e8f2ed" },
    { k: "plant", x: 20, y: 170, s: 1.5 },
  ],
  visits: [
    ...walls(),
    // front door + calendar on the wall
    { k: "box", x: 110, y: T, w: 34, d: 2, h: 64, c: C.woodDark },
    { k: "box", x: 136, y: T + 1, z: 30, w: 3, d: 2, h: 3, c: C.marigold },
    { k: "box", x: 30, y: T, z: 38, w: 50, d: 2, h: 36, c: C.white },
    ...[0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3, 4].map((cc) => ({ k: "box", x: 35 + cc * 9, y: T + 1, z: 42 + r * 7, w: 6, d: 1.4, h: 4, c: r === 1 && cc === 2 ? C.terra : C.linen }) as Prim)),
    { k: "plate", x: 96, y: 14, w: 60, d: 40, c: C.rug2, r: 4 },
    ...chair(40, 110, "w", C.sofa),
    ...table(70, 110, 30, 30, 18),
    ...chair(104, 116, "e", C.sofa),
    { k: "plant", x: 160, y: 20, s: 1.4 },
    { k: "plant", x: 20, y: 170, s: 1.4 },
    ...lamp(170, 170),
  ],
};

export type SceneKey = keyof typeof SCENES;
