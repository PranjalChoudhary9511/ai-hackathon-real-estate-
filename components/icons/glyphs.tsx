/**
 * Every Space glyphs — a hand-drawn, duotone icon set used for listing facts,
 * utility cards and the "what we verify" strip.
 *
 * Two ideas make these read as drawn-for-Every Space rather than stock icons:
 *  1. Print look: every object has a soft colour plate offset a hair down-right
 *     of its ink outline (like a slightly mis-registered riso print), plus a
 *     faint ground shadow.
 *  2. They carry real data: the compass points the flat's actual facing, the
 *     tower lights the actual floor, the drop is filled to real supply hours,
 *     the train wears its real Namma Metro line colour, and so on.
 *
 * Motion is pure CSS (see `.glyph` rules in globals.css) and plays when any
 * ancestor with the `glyph-host` class is hovered or focused, so these work
 * in Server Components with zero JS.
 */
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Base = { size?: number; className?: string };
type Tone = "good" | "warn" | "bad";

const INK = {
  fill: "none",
  stroke: "var(--g-ink)",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const TONE_FILL: Record<Tone, string> = { good: "var(--g-green)", warn: "var(--g-gold)", bad: "var(--g-red)" };

/** Official-ish Namma Metro line colours. */
export const METRO_LINE_COLOR: Record<string, string> = {
  Purple: "#7b3f9e",
  Green: "#2f9a52",
  Yellow: "#e9b600",
  Pink: "#e0609a",
  Blue: "#2f6fd6",
  Red: "#d23b3b",
};

function Svg({ size = 44, className, children }: Base & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={cn("glyph", className)} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** Mis-registered colour plate that sits under the ink layer. */
function Plate({ children }: { children: ReactNode }) {
  return <g transform="translate(1.6 1.8)">{children}</g>;
}

function Shadow({ cx = 24, cy = 42.5, rx = 15 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={1.7} fill="var(--g-ink)" opacity={0.08} />;
}

/** Seamless sine wave from x=-24 to x=72, closed down to the bottom edge. */
function wavePath(y: number, amp = 1.6, len = 12) {
  let d = `M-24 ${y}`;
  for (let x = -24; x < 72; x += len) d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  return `${d} V48 H-24 Z`;
}

function badgePath(cx: number, cy: number, ro: number, ri: number, n = 12) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

/* ───────────────────────── home facts ───────────────────────── */

export function BedGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <rect x="8" y="13" width="6" height="25" rx="3" fill="var(--g-terra-soft)" />
        <path d="M8 27h32a2 2 0 0 1 2 2v5H8z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="8" y="13" width="6" height="25" rx="3" fill="var(--g-paper)" />
        <path d="M14 27h26a2 2 0 0 1 2 2v5H14" fill="var(--g-paper)" />
        <path d="M40 34v4" />
        <rect x="15.5" y="21.5" width="9" height="5.5" rx="2.6" fill="var(--g-paper)" />
        <g className="g-blanket">
          <path d="M21 32.5V27c0-2.7 2-4.6 4.6-4.6H38c2.3 0 4 1.8 4 4.1v6c0 1.1-.9 2-2 2H23a2 2 0 0 1-2-2z" fill="var(--g-terra)" />
          <path d="M26.5 22.6c-.8 2.4-.8 6.4 0 11.8" stroke="var(--g-paper)" strokeWidth="1.2" opacity="0.8" />
        </g>
      </g>
      <g className="g-z" fill="none" stroke="var(--g-terra)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 9h4l-4 4.5h4" />
        <path d="M36.5 4h2.6l-2.6 3h2.6" strokeWidth="1.1" />
      </g>
    </Svg>
  );
}

export function BathGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <path d="M7 24h34v3a9 9 0 0 1-9 9H16a9 9 0 0 1-9-9z" fill="var(--g-water-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M11 24V11.5a4 4 0 0 1 8 0" />
        <path d="M16 12.5h6" strokeWidth="2.2" />
        <path d="M17.2 15.5v1.2M19 15.5v2M20.8 15.5v1.2" stroke="var(--g-water)" strokeWidth="1.2" className="g-drip" />
        <path d="M7 24h34v3a9 9 0 0 1-9 9H16a9 9 0 0 1-9-9z" fill="var(--g-paper)" />
        <path d="M9.2 27.5h29.6" stroke="var(--g-water)" strokeWidth="1.4" />
        <path d="M5 24h38" strokeWidth="2.2" />
        <path d="M14 35.5l-2 4M34 35.5l2 4" />
      </g>
      <g fill="var(--g-paper)" stroke="var(--g-water)" strokeWidth="1.2">
        <circle className="g-bubble" style={{ ["--d" as string]: "0ms" }} cx="24" cy="20.5" r="2" />
        <circle className="g-bubble" style={{ ["--d" as string]: "160ms" }} cx="29.5" cy="17.5" r="1.5" />
        <circle className="g-bubble" style={{ ["--d" as string]: "80ms" }} cx="34" cy="20.8" r="2.4" />
      </g>
    </Svg>
  );
}

export function AreaGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Plate>
        <path d="M8 12h21v10h10v16H8z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M8 12h21v10h10v16H8z" fill="var(--g-paper)" strokeWidth="2.6" />
        <path d="M8 26h7M21 26h8" strokeWidth="2" />
        <path d="M15 26a6 6 0 0 0 6 6" strokeWidth="1" strokeDasharray="1.6 1.6" />
        <path d="M11 15l3 3M11 19l3 3M15 15l3 3" stroke="var(--g-terra)" strokeWidth="0.9" opacity="0.5" />
      </g>
      <g fill="none" stroke="var(--g-terra)" strokeWidth="1.3" strokeLinecap="round">
        <path className="g-draw" pathLength={1} d="M8 6.5h21" />
        <path d="M8 5v3M29 5v3" />
        <path className="g-draw" pathLength={1} d="M43.5 22v16" style={{ ["--d" as string]: "120ms" }} />
        <path d="M42 22h3M42 38h3" />
      </g>
    </Svg>
  );
}

/** Tower with the listing's actual floor lit; a lift car rides up to it on hover. */
export function FloorGlyph({ floor, total, ...p }: Base & { floor: number; total: number }) {
  if (total <= 1) return <HouseGlyph {...p} />;
  const n = Math.min(total, 8);
  const idx = Math.round((Math.min(floor, total - 1) / (total - 1)) * (n - 1));
  const top = 9;
  const h = 31 / n;
  const rowY = (i: number) => top + (n - 1 - i) * h; // i = 0 is ground
  const litY = rowY(idx);
  return (
    <Svg {...p}>
      <Shadow rx={14} />
      <Plate>
        <rect x="14" y={top} width="18" height={31} fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M23 9V4.5M21 4.5h4" strokeWidth="1.3" />
        <rect x="14" y={top} width="18" height={31} fill="var(--g-paper)" />
        <rect x="14" y={litY} width="18" height={h} fill="var(--g-terra)" />
        {Array.from({ length: n - 1 }, (_, i) => (
          <path key={i} d={`M14 ${top + (i + 1) * h}h18`} strokeWidth="0.9" opacity="0.55" />
        ))}
        {Array.from({ length: n }, (_, i) =>
          i === idx ? null : (
            <path key={`w${i}`} d={`M17.5 ${rowY(i) + h / 2}h3M25.5 ${rowY(i) + h / 2}h3`} stroke="var(--g-water)" strokeWidth="1.1" opacity="0.8" />
          ),
        )}
        <path d={`M17.5 ${litY + h / 2}h3M25.5 ${litY + h / 2}h3`} stroke="var(--g-gold-soft)" strokeWidth="1.3" />
        <path d="M9 40h30" />
        <path d="M37 9v31" strokeWidth="0.9" strokeDasharray="1.4 1.6" opacity="0.6" />
      </g>
      <rect
        className="g-lift"
        style={{ ["--lift" as string]: `${rowY(0) - litY}px` }}
        x="35.4"
        y={litY + 0.4}
        width="3.2"
        height={Math.max(h - 0.8, 2.4)}
        rx="0.8"
        fill="var(--g-ink)"
      />
      <path d={`M9.5 ${litY + h / 2 - 2.2}l3 2.2-3 2.2z`} fill="var(--g-terra)" />
    </Svg>
  );
}

export function HouseGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <path d="M11 22l13-11 13 11v17H11z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M11 22v17h26V22" fill="var(--g-paper)" />
        <path d="M7.5 24.5L24 10.5l16.5 14" stroke="var(--g-terra)" strokeWidth="2.4" />
        <path d="M31 14.5V9.5h3.5v8" />
        <rect x="20.5" y="28" width="7" height="11" rx="1" fill="var(--g-terra-soft)" />
        <path className="g-window" d="M14.5 27h3.5v3.5h-3.5zM30 27h3.5v3.5H30z" fill="var(--g-water-soft)" strokeWidth="1.2" />
      </g>
    </Svg>
  );
}

export function SofaGlyph({ level, ...p }: Base & { level: "unfurnished" | "semi" | "full" | string }) {
  const empty = level === "unfurnished";
  return (
    <Svg {...p}>
      <Shadow cx={21} rx={17} />
      {level === "full" && (
        <g {...INK} strokeWidth="1.3">
          <rect x="11.5" y="5.5" width="13" height="9" rx="1" fill="var(--g-paper)" />
          <path d="M13.5 12.5l3.5-3.5 2.5 2.5 1.5-1.5 2 2.5" stroke="var(--g-green)" />
        </g>
      )}
      {!empty && (
        <>
          <path className="g-glow" d="M39 14.5l-6 22h18l-6-22z" fill="var(--g-gold-soft)" />
          <g {...INK}>
            <path d="M42 15v23M39.5 39h5" />
            <path d="M38.5 9.5h7l1.8 5.5H36.7z" fill="var(--g-gold)" />
          </g>
        </>
      )}
      <g opacity={empty ? 0.45 : 1}>
        {!empty && (
          <Plate>
            <path d="M5 25a3 3 0 0 1 6 0v3h20v-3a3 3 0 0 1 6 0v8H5z" fill="var(--g-terra-soft)" />
          </Plate>
        )}
        <g {...INK} strokeDasharray={empty ? "2 2" : undefined}>
          <path d="M8 25v-6a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v6" fill={empty ? "none" : "var(--g-paper)"} />
          <path d="M5 25a3 3 0 0 1 6 0v3h20v-3a3 3 0 0 1 6 0v8H5z" fill={empty ? "none" : "var(--g-terra)"} />
          <path d="M21 16.5v11.5" />
          <path d="M8 33v4M34 33v4" />
        </g>
      </g>
      {empty && (
        <g {...INK} strokeWidth="1.4">
          <path d="M30 30h12v9H30z" fill="var(--g-wood-soft)" />
          <path d="M30 30l2-3h12l-2 3M42 30l2-3v9l-2 3" fill="var(--g-wood-soft)" />
          <path d="M36 30v3" />
        </g>
      )}
    </Svg>
  );
}

const DIR_ANGLE: Record<string, number> = {
  north: 0, "north-east": 45, northeast: 45, east: 90, "south-east": 135, southeast: 135,
  south: 180, "south-west": 225, southwest: 225, west: 270, "north-west": 315, northwest: 315,
};

/** Compass whose needle points the listing's actual facing. */
export function CompassGlyph({ facing, ...p }: Base & { facing: string }) {
  const a = DIR_ANGLE[facing.trim().toLowerCase()] ?? 0;
  return (
    <Svg {...p}>
      <Plate>
        <circle cx="24" cy="24" r="17" fill="var(--g-gold-soft)" />
      </Plate>
      <g {...INK}>
        <circle cx="24" cy="24" r="17" fill="var(--g-paper)" />
        <circle cx="24" cy="24" r="13.5" strokeWidth="0.8" opacity="0.4" />
        {Array.from({ length: 16 }, (_, i) => {
          const t = (i * Math.PI) / 8;
          const r1 = i % 4 === 0 ? 13 : i % 2 === 0 ? 14.4 : 15.3;
          return (
            <path
              key={i}
              d={`M${(24 + 16.3 * Math.sin(t)).toFixed(2)} ${(24 - 16.3 * Math.cos(t)).toFixed(2)}L${(24 + r1 * Math.sin(t)).toFixed(2)} ${(24 - r1 * Math.cos(t)).toFixed(2)}`}
              strokeWidth={i % 4 === 0 ? 1.4 : 0.8}
            />
          );
        })}
      </g>
      <text x="24" y="12.4" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="var(--g-terra)" style={{ fontFamily: "var(--font-sans)" }}>
        N
      </text>
      <g transform={`rotate(${a} 24 24)`}>
        <g className="g-needle">
          <path d="M24 10.5l3.4 13.5h-6.8z" fill="var(--g-terra)" stroke="var(--g-ink)" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M24 37.5L20.6 24h6.8z" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="2" fill="var(--g-ink)" />
          <circle cx="24" cy="24" r="0.7" fill="var(--g-paper)" />
        </g>
      </g>
    </Svg>
  );
}

/** Cut log: one growth ring per year (capped), or a sapling for new builds. */
export function AgeGlyph({ years, ...p }: Base & { years: number }) {
  if (!years) {
    return (
      <Svg {...p}>
        <Shadow />
        <Plate>
          <path d="M15 30h18l-2.5 10h-13z" fill="var(--g-terra-soft)" />
        </Plate>
        <g {...INK}>
          <path d="M15 30h18l-2.5 10h-13z" fill="var(--g-terra)" />
          <path d="M14 30h20" strokeWidth="2.2" />
          <g className="g-sprout">
            <path d="M24 30V17" stroke="var(--g-green)" />
            <path d="M24 21c-6 0-9-4-9-8 5 0 9 3 9 8z" fill="var(--g-green-soft)" />
            <path d="M24 18c0-5 4-9 10-9 0 5-4 9-10 9z" fill="var(--g-green)" />
          </g>
        </g>
      </Svg>
    );
  }
  const n = Math.max(2, Math.min(years, 7));
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <circle cx="24" cy="24" r="17" fill="var(--g-wood)" />
      </Plate>
      <g {...INK}>
        <circle cx="24" cy="24" r="17" fill="var(--g-wood-soft)" />
        <circle cx="24" cy="24" r="17" stroke="var(--g-wood)" strokeWidth="3" />
        <circle cx="24" cy="24" r="17" />
      </g>
      <g fill="none" stroke="var(--g-wood)" strokeWidth="1.1">
        {Array.from({ length: n }, (_, i) => {
          const r = 2.2 + ((i + 1) * 11.6) / n;
          return (
            <ellipse
              key={i}
              className="g-ring"
              style={{ ["--d" as string]: `${i * 70}ms` }}
              cx={24 + (i % 2 ? 0.5 : -0.4)}
              cy={24 + (i % 3 ? 0.3 : -0.5)}
              rx={r}
              ry={r * 0.96}
            />
          );
        })}
      </g>
      <circle cx="23.6" cy="24.3" r="1.3" fill="var(--g-wood)" />
      <path d="M25 22.5l8.5-9.5" stroke="var(--g-ink)" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
    </Svg>
  );
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Tear-off calendar page showing the real date; a green tick when it's available now. */
export function CalendarGlyph({ date, now = false, ...p }: Base & { date?: Date; now?: boolean }) {
  const page = (cls?: string) => (
    <g className={cls}>
      <rect x="9" y="10" width="30" height="29" rx="4" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.7" />
      <path d="M9 14a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v5H9z" fill="var(--g-terra)" stroke="var(--g-ink)" strokeWidth="1.7" strokeLinejoin="round" />
      {date ? (
        <>
          <text x="24" y="17.2" textAnchor="middle" fontSize="5.4" fontWeight="800" letterSpacing="0.8" fill="var(--g-paper)" style={{ fontFamily: "var(--font-sans)" }}>
            {MONTHS[date.getMonth()]}
          </text>
          <text x="24" y="33.6" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--g-ink)" style={{ fontFamily: "var(--font-sans)", fontVariantNumeric: "tabular-nums" }}>
            {date.getDate()}
          </text>
        </>
      ) : (
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const x = 14 + (i % 4) * 6.7;
            const y = 24 + Math.floor(i / 4) * 5.2;
            return i === 6 ? (
              <circle key={i} cx={x} cy={y} r="2.5" fill="var(--g-terra)" />
            ) : (
              <circle key={i} cx={x} cy={y} r="1.15" fill="var(--g-ink)" opacity={i > 9 ? 0.15 : 0.35} />
            );
          })}
        </g>
      )}
    </g>
  );
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <rect x="9" y="10" width="30" height="29" rx="4" fill="var(--g-terra-soft)" />
      </Plate>
      {page()}
      {page("g-tear")}
      <g {...INK} strokeWidth="2.2">
        <path d="M17 7v5.5M31 7v5.5" />
      </g>
      {now && (
        <g className="g-pop">
          <circle cx="37.5" cy="36.5" r="6" fill="var(--g-green)" stroke="var(--g-paper)" strokeWidth="1.6" />
          <path d="M35 36.6l1.7 1.7 3.4-3.6" fill="none" stroke="var(--g-paper)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </Svg>
  );
}

export function ChairGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <rect x="15" y="6" width="18" height="17" rx="5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="15" y="6" width="18" height="17" rx="5" fill="var(--g-terra)" />
        <path d="M19 11h10" stroke="var(--g-paper)" strokeWidth="1.2" opacity="0.7" />
        <path d="M12 21v4a2 2 0 0 0 2 2M36 21v4a2 2 0 0 1-2 2" />
        <rect x="13" y="25" width="22" height="5" rx="2.5" fill="var(--g-paper)" />
        <path d="M24 30v6M15 40l9-4 9 4M24 36v4" />
        <circle cx="15" cy="40.5" r="1.3" fill="var(--g-ink)" />
        <circle cx="33" cy="40.5" r="1.3" fill="var(--g-ink)" />
      </g>
    </Svg>
  );
}

/* ───────────────────────── utilities ───────────────────────── */

/** Water drop filled to `level` (0–1, e.g. supply hours / 24). */
export function WaterGlyph({ level, ...p }: Base & { level: number }) {
  const id = useId().replace(/:/g, "");
  const lv = Math.max(0.08, Math.min(level, 1));
  const y = 41 - lv * 33;
  const drop = "M24 6.5C24 6.5 12 20.5 12 29.2a12 12 0 0 0 24 0C36 20.5 24 6.5 24 6.5z";
  return (
    <Svg {...p}>
      <Shadow rx={11} />
      <defs>
        <clipPath id={`drop${id}`}>
          <path d={drop} />
        </clipPath>
      </defs>
      <Plate>
        <path d={drop} fill="var(--g-water-soft)" />
      </Plate>
      <path d={drop} fill="var(--g-paper)" />
      <g clipPath={`url(#drop${id})`}>
        <path className="g-wave" d={wavePath(y, 1.5, 12)} fill="var(--g-water)" opacity="0.9" />
        <path className="g-wave g-wave-slow" d={wavePath(y + 1.2, 1.2, 12)} fill="var(--g-water)" />
      </g>
      <path d={drop} {...INK} />
      <path d="M17.2 27c0-3.2 1.6-6.4 3.4-8.8" fill="none" stroke="var(--g-paper)" strokeWidth="1.8" strokeLinecap="round" opacity="0.95" />
    </Svg>
  );
}

const BACKUP_CELLS: Record<string, number> = { "Full DG backup": 4, "Inverter only": 2, "Lifts & common areas": 1, None: 0 };

/** Battery with one cell per level of backup, and a bolt that flickers on hover. */
export function PowerGlyph({ backup, cells, tone = "good", ...p }: Base & { backup?: string; cells?: number; tone?: Tone }) {
  const filled = cells ?? BACKUP_CELLS[backup ?? ""] ?? 0;
  const fill = filled >= 4 ? "var(--g-green)" : filled >= 2 ? "var(--g-gold)" : "var(--g-red)";
  const bolt = "M26 7.5h5.5l-5 12h6.5L19 41l3-15.5h-6.4z";
  return (
    <Svg {...p}>
      <Shadow />
      <Plate>
        <rect x="6" y="14" width="31" height="20" rx="4" fill={tone === "bad" ? "var(--g-red-soft)" : "var(--g-gold-soft)"} />
      </Plate>
      <g {...INK}>
        <rect x="6" y="14" width="31" height="20" rx="4" fill="var(--g-paper)" />
        <rect x="37" y="20" width="4" height="8" rx="1.5" fill="var(--g-ink)" />
      </g>
      {Array.from({ length: 4 }, (_, i) => (
        <rect
          key={i}
          className={i < filled ? "g-cell" : undefined}
          style={{ ["--i" as string]: i }}
          x={9.3 + i * 6.6}
          y="17.3"
          width="5.4"
          height="13.4"
          rx="1.3"
          fill={i < filled ? fill : "var(--g-ink)"}
          opacity={i < filled ? 1 : 0.08}
        />
      ))}
      <path d={bolt} fill="none" stroke="var(--g-paper)" strokeWidth="4.5" strokeLinejoin="round" />
      <path className="g-bolt" d={bolt} fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1.5" strokeLinejoin="round" />
    </Svg>
  );
}

/** Namma Metro train front in its line colour; falls back to a bus when there's no metro. */
export function MetroGlyph({ line, ...p }: Base & { line: string | null }) {
  if (!line) return <BusGlyph {...p} />;
  const c = METRO_LINE_COLOR[line] ?? "var(--g-terra)";
  return (
    <Svg {...p}>
      <g {...INK} strokeWidth="1.3">
        <path d="M6 42.5h36" />
        <path d="M17 6l7-3.2L31 6M15.5 6h17" />
      </g>
      <g className="g-train">
        <Plate>
          <rect x="10" y="8" width="28" height="29" rx="6" fill={c} opacity="0.35" />
        </Plate>
        <g {...INK}>
          <rect x="10" y="8" width="28" height="29" rx="6" fill="var(--g-paper)" />
          <path d="M10 26h28v4H10z" fill={c} stroke="none" />
          <path d="M10.2 26h27.6M10.2 30h27.6" strokeWidth="1" />
          <rect x="13.5" y="12" width="21" height="10.5" rx="2.5" fill="var(--g-water-soft)" />
          <path d="M16.5 20l5-5.5M20.5 21l4-4.5" stroke="var(--g-paper)" strokeWidth="1.4" />
          <path d="M19 37l-3 5.5M29 37l3 5.5M17.6 40h12.8" />
        </g>
        <rect x="19.5" y="9.4" width="9" height="2.2" rx="1" fill={c} />
        <circle className="g-light" cx="15.5" cy="33.3" r="1.7" fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1" />
        <circle className="g-light" cx="32.5" cy="33.3" r="1.7" fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1" />
      </g>
    </Svg>
  );
}

export function BusGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={14} />
      <g className="g-train">
        <Plate>
          <rect x="10" y="7" width="28" height="30" rx="5" fill="var(--g-ink)" opacity="0.12" />
        </Plate>
        <g {...INK}>
          <path d="M10 15H7.5v6M38 15h2.5v6" strokeWidth="1.3" />
          <rect x="10" y="7" width="28" height="30" rx="5" fill="var(--g-paper)" />
          <rect x="13" y="9.5" width="22" height="3.5" rx="1" fill="var(--g-ink)" />
          <rect x="13" y="15" width="22" height="11" rx="2" fill="var(--g-water-soft)" />
          <path d="M16 23.5l5-6" stroke="var(--g-paper)" strokeWidth="1.4" />
          <path d="M10 29.5h28" strokeWidth="1" />
          <path d="M14 37v4M34 37v4" strokeWidth="2.6" />
        </g>
        <circle className="g-light" cx="15.5" cy="33" r="1.7" fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1" />
        <circle className="g-light" cx="32.5" cy="33" r="1.7" fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1" />
        <path d="M15.5 11.2h8" stroke="var(--g-gold)" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </Svg>
  );
}

const FLOOD_Y: Record<string, number> = { low: 41.5, medium: 35.5, high: 29.5 };

/** House with the water line drawn at the locality's flood level. */
export function FloodGlyph({ risk, ...p }: Base & { risk: string }) {
  const id = useId().replace(/:/g, "");
  const y = FLOOD_Y[risk.toLowerCase()] ?? 41.5;
  return (
    <Svg {...p}>
      <defs>
        <clipPath id={`fl${id}`}>
          <rect x="2" y="0" width="44" height="46" rx="4" />
        </clipPath>
      </defs>
      <Plate>
        <path d="M12 23l12-10.5L36 23v17H12z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M12 23v17h24V23" fill="var(--g-paper)" />
        <path d="M8.5 25.5L24 11.5l15.5 14" stroke="var(--g-terra)" strokeWidth="2.4" />
        <rect x="21" y="29" width="6.5" height="11" rx="1" fill="var(--g-terra-soft)" />
        <path d="M15 27.5h3.5V31H15zM29.5 27.5H33V31h-3.5z" fill="var(--g-water-soft)" strokeWidth="1.2" />
      </g>
      <g clipPath={`url(#fl${id})`}>
        <path className="g-wave" d={wavePath(y, 1.5, 9)} fill="var(--g-water)" opacity="0.32" />
        <path className="g-wave g-wave-slow" d={wavePath(y + 1.4, 1.2, 9)} fill="var(--g-water)" opacity="0.55" />
      </g>
      <path d={`M4 ${y + 0.2}h40`} stroke="var(--g-water)" strokeWidth="0.8" strokeDasharray="1.5 2" opacity="0.9" />
    </Svg>
  );
}

export function GeneratorGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <circle className="g-smoke" style={{ ["--d" as string]: "0ms" }} cx="37" cy="9" r="2" fill="var(--g-ink)" opacity="0.15" />
      <circle className="g-smoke" style={{ ["--d" as string]: "220ms" }} cx="40" cy="5.5" r="2.6" fill="var(--g-ink)" opacity="0.1" />
      <Plate>
        <rect x="6" y="17" width="33" height="19" rx="3" fill="var(--g-gold-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M32 17v-6h4" />
        <rect x="6" y="17" width="33" height="19" rx="3" fill="var(--g-gold)" />
        <path d="M10 22h11M10 25.5h11M10 29h11" strokeWidth="1.2" opacity="0.75" />
        <rect x="25" y="21" width="10" height="8.5" rx="1.5" fill="var(--g-paper)" />
        <path d="M27.5 27.5a2.5 2.5 0 0 1 5 0" strokeWidth="1" />
        <path className="g-gauge" d="M30 27.5l1.8-2.4" stroke="var(--g-red)" strokeWidth="1.1" />
        <path d="M10 36v3.5M35 36v3.5" strokeWidth="2.2" />
      </g>
    </Svg>
  );
}

export function RupeeGlyph(p: Base) {
  const coin = (y: number, cls?: string) => (
    <g className={cls} key={y}>
      <path d={`M10 ${y}v3.2a9 3 0 0 0 18 0V${y}`} fill="var(--g-gold)" stroke="var(--g-ink)" strokeWidth="1.5" />
      <ellipse cx="19" cy={y} rx="9" ry="3" fill="var(--g-gold-soft)" stroke="var(--g-ink)" strokeWidth="1.5" />
    </g>
  );
  return (
    <Svg {...p}>
      <Shadow cx={22} />
      <g transform="rotate(-9 30 18)">
        <Plate>
          <rect x="17" y="8" width="25" height="15" rx="2" fill="var(--g-green-soft)" />
        </Plate>
        <g {...INK} strokeWidth="1.5">
          <rect x="17" y="8" width="25" height="15" rx="2" fill="var(--g-paper)" />
          <rect x="19.5" y="10.5" width="20" height="10" rx="1.2" stroke="var(--g-green)" strokeWidth="0.9" />
        </g>
        <text x="31.5" y="19" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="var(--g-green)" style={{ fontFamily: "var(--font-sans)" }}>
          ₹
        </text>
      </g>
      {coin(36)}
      {coin(31.5)}
      {coin(27, "g-hop")}
    </Svg>
  );
}

/** Clipboard of ticked checks; ticks redraw on hover. */
export function ChecklistGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={13} />
      <Plate>
        <rect x="10" y="8" width="27" height="33" rx="3.5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="10" y="8" width="27" height="33" rx="3.5" fill="var(--g-paper)" />
        <rect x="17.5" y="5" width="12" height="6.5" rx="2" fill="var(--g-terra)" />
        <path d="M23 18.5h9.5M23 25.5h9.5M23 32.5h6.5" strokeWidth="1.3" opacity="0.4" />
      </g>
      <g fill="none" stroke="var(--g-green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {[18, 25, 32].map((y, i) => (
          <path key={y} className="g-draw" style={{ ["--d" as string]: `${i * 120}ms` }} pathLength={1} d={`M14 ${y}l2.2 2.2 4-4.4`} />
        ))}
      </g>
    </Svg>
  );
}

/** Document with a wax seal that stamps on hover. */
export function DeedGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={13} />
      <Plate>
        <path d="M10 6h17l8 8v28H10z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M10 6h17l8 8v28H10z" fill="var(--g-paper)" />
        <path d="M27 6v8h8" />
        <path d="M14.5 17h9M14.5 21.5h15M14.5 26h12" strokeWidth="1.2" opacity="0.45" />
      </g>
      <g className="g-stamp">
        <path d="M28 38.5l-2.2 6.5 3.2-1.6 2.2 2.6.8-6.4M34 38.5l2.2 6.5-3.2-1.6-2.2 2.6" fill="var(--g-terra-600)" stroke="var(--g-ink)" strokeWidth="1" strokeLinejoin="round" />
        <path d={badgePath(31, 34, 7.2, 6.2, 14)} fill="var(--g-terra)" stroke="var(--g-ink)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M28 34.2l2 2 4-4.2" fill="none" stroke="var(--g-paper)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Svg>
  );
}

/* ───────────────────────── trust strip ───────────────────────── */

/** ID card with a verified seal (DigiLocker KYC). */
export function IdGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={15} cy={40} />
      <Plate>
        <rect x="5" y="10" width="34" height="25" rx="3.5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="5" y="10" width="34" height="25" rx="3.5" fill="var(--g-paper)" />
        <path d="M5 15.5h34" strokeWidth="1" opacity="0.35" />
        <rect x="9" y="18.5" width="10" height="12" rx="1.6" fill="var(--g-terra-soft)" strokeWidth="1.3" />
        <circle cx="14" cy="23" r="2.2" fill="var(--g-terra)" strokeWidth="1" />
        <path d="M10.3 30.4a3.7 3.7 0 0 1 7.4 0" fill="var(--g-terra)" strokeWidth="1" />
        <path d="M22.5 21h11M22.5 25h8M22.5 29h5" strokeWidth="1.3" opacity="0.45" />
        <path d="M8.5 12.8h6" stroke="var(--g-terra)" strokeWidth="1.3" />
      </g>
      <g className="g-pop">
        <path d={badgePath(37, 34, 7.4, 6.3, 12)} fill="var(--g-green)" stroke="var(--g-paper)" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M34 34.2l2 2 4-4.2" fill="none" stroke="var(--g-paper)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Svg>
  );
}

/** A little globe with an orbit arrow — the 360° tour. */
export function PanoGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Plate>
        <circle cx="24" cy="24" r="13" fill="var(--g-water-soft)" />
      </Plate>
      <g {...INK}>
        <circle cx="24" cy="24" r="13" fill="var(--g-paper)" />
        <ellipse cx="24" cy="24" rx="13" ry="4.6" strokeWidth="1.1" opacity="0.55" />
        <ellipse className="g-spin" cx="24" cy="24" rx="5.4" ry="13" strokeWidth="1.3" stroke="var(--g-water)" />
        <path d="M24 11v26" strokeWidth="1" opacity="0.35" />
      </g>
      <g fill="none" stroke="var(--g-terra)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.5 31.5C5 29.6 2.5 27 2.5 24c0-5.8 9.6-10.5 21.5-10.5S45.5 18.2 45.5 24c0 4.7-6.2 8.6-15 10" />
        <path d="M33.5 30.6l-3.3 3.5 3.8 2.8" />
      </g>
    </Svg>
  );
}

/** Phone receiver, struck out — no brokers, no spam calls. */
export function NoCallGlyph(p: Base) {
  return (
    <Svg {...p}>
      <g className="g-shake">
        <Plate>
          <path d="M10 9c3-2 7-1 9 1l2.5 2.5c1.2 1.2 1 3-.4 4l-2.6 1.8c1.5 3.6 4.8 7 8.4 8.6l1.8-2.6c1-1.4 2.8-1.6 4-.4l2.5 2.5c2 2 3 6 1 9-1.8 2.6-5 3-8 1.8C17.5 33 12.5 28 9 19.5 7.7 16 7.8 11.3 10 9z" fill="var(--g-terra-soft)" />
        </Plate>
        <path d="M10 9c3-2 7-1 9 1l2.5 2.5c1.2 1.2 1 3-.4 4l-2.6 1.8c1.5 3.6 4.8 7 8.4 8.6l1.8-2.6c1-1.4 2.8-1.6 4-.4l2.5 2.5c2 2 3 6 1 9-1.8 2.6-5 3-8 1.8C17.5 33 12.5 28 9 19.5 7.7 16 7.8 11.3 10 9z" fill="var(--g-terra)" stroke="var(--g-ink)" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M11.4 12.6c-.6 1.8-.4 4 .4 6" fill="none" stroke="var(--g-paper)" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
      </g>
      <path d="M8.5 40L40 8.5" stroke="var(--g-paper)" strokeWidth="6" strokeLinecap="round" />
      <path d="M8.5 40L40 8.5" stroke="var(--g-red)" strokeWidth="2.6" strokeLinecap="round" />
    </Svg>
  );
}

/** Two flatmates with a heart that beats on hover. */
export function MatesGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={16} cy={41} />
      <g {...INK}>
        <path d="M21 39.5a10 10 0 0 1 20 0z" fill="var(--g-gold)" />
        <circle cx="31" cy="21.5" r="5.6" fill="var(--g-gold-soft)" />
        <path d="M7 39.5a10.5 10.5 0 0 1 21 0z" fill="var(--g-terra)" />
        <circle cx="17.5" cy="23" r="6" fill="var(--g-terra-soft)" />
        <path d="M13 20.5c1.5-3.4 6.5-4 9-1" strokeWidth="1.3" />
      </g>
      <path
        className="g-beat"
        d="M38 7.2c-1.2-2.4-5-1.9-5 .9 0 2.4 3.3 4.4 5 5.7 1.7-1.3 5-3.3 5-5.7 0-2.8-3.8-3.3-5-.9z"
        fill="var(--g-red)"
        stroke="var(--g-ink)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Two office towers — tech parks. */
export function CampusGlyph(p: Base) {
  return (
    <Svg {...p}>
      <g {...INK} strokeWidth="2" strokeOpacity={0.7}>
        <rect x="8" y="16" width="14" height="25" rx="1.5" fill="var(--g-paper)" />
        <rect x="24" y="6" width="16" height="35" rx="1.5" fill="var(--g-paper)" />
        <path d="M4 41h40" />
      </g>
      <g className="g-windows" fill="currentColor">
        {[21, 26.5, 32].map((y) => (
          <rect key={y} x="12" y={y} width="6" height="2.4" rx="0.8" />
        ))}
        {[11, 16.5, 22, 27.5, 33].map((y) => (
          <rect key={y} x="28.5" y={y} width="7" height="2.4" rx="0.8" />
        ))}
      </g>
    </Svg>
  );
}

/** Tiny Namma Metro line roundel for locality lists. */
export function LineDot({ line, size = 16, className }: { line: string | null; size?: number; className?: string }) {
  const c = line ? (METRO_LINE_COLOR[line] ?? "var(--g-terra)") : null;
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} className={cn("glyph", className)} aria-hidden="true" focusable="false">
      {c ? (
        <>
          <circle className="g-ping" cx="8" cy="8" r="7" fill={c} opacity="0.18" />
          <circle cx="8" cy="8" r="5" fill={c} />
          <circle cx="8" cy="8" r="2" fill="#fff" />
        </>
      ) : (
        <circle cx="8" cy="8" r="5" fill="none" stroke="var(--g-ink)" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="2 2" />
      )}
    </svg>
  );
}

export const TONE_LABEL: Record<Tone, string> = { good: "Reliable", warn: "Check", bad: "Risk" };
export { TONE_FILL };
export type { Tone };

/* ───────────────────────── process & trust ───────────────────────── */

/** Wall clock; minute hand sweeps on hover. Optional little pill (e.g. "24×7"). */
export function ClockGlyph({ badge, ...p }: Base & { badge?: string }) {
  return (
    <Svg {...p}>
      <Plate>
        <circle cx="24" cy="23" r="16" fill="var(--g-gold-soft)" />
      </Plate>
      <g {...INK}>
        <circle cx="24" cy="23" r="16" fill="var(--g-paper)" />
        {Array.from({ length: 12 }, (_, i) => {
          const t = (i * Math.PI) / 6;
          const r1 = i % 3 === 0 ? 11.8 : 13.2;
          return <path key={i} d={`M${(24 + 14.4 * Math.sin(t)).toFixed(2)} ${(23 - 14.4 * Math.cos(t)).toFixed(2)}L${(24 + r1 * Math.sin(t)).toFixed(2)} ${(23 - r1 * Math.cos(t)).toFixed(2)}`} strokeWidth={i % 3 === 0 ? 1.4 : 0.8} />;
        })}
        <path className="g-hour" d="M24 23l-5 3" strokeWidth="2.2" />
        <path className="g-min" d="M24 23V12" strokeWidth="1.6" stroke="var(--g-terra)" />
        <circle cx="24" cy="23" r="1.6" fill="var(--g-ink)" />
      </g>
      {badge && (
        <g>
          <rect x="25" y="33" width="21" height="10" rx="5" fill="var(--g-terra)" stroke="var(--g-paper)" strokeWidth="1.4" />
          <text x="35.5" y="40.3" textAnchor="middle" fontSize="6.2" fontWeight="800" fill="var(--g-paper)" style={{ fontFamily: "var(--font-sans)" }}>
            {badge}
          </text>
        </g>
      )}
    </Svg>
  );
}

/** Two chat bubbles; the front one "types" on hover. */
export function ChatGlyph(p: Base) {
  return (
    <Svg {...p}>
      <g {...INK}>
        <path d="M24 19h13a5 5 0 0 1 5 5v7a5 5 0 0 1-5 5h-1l1.5 5-6.5-5H24a5 5 0 0 1-5-5v-7a5 5 0 0 1 5-5z" fill="var(--g-gold-soft)" />
      </g>
      <Plate>
        <path d="M11 8h17a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H17l-7 5.5 1.5-5.5H11a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M11 8h17a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H17l-7 5.5 1.5-5.5H11a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5z" fill="var(--g-terra)" />
      </g>
      <g fill="var(--g-paper)">
        {[13.5, 19.5, 25.5].map((x, i) => (
          <circle key={x} className="g-dot" style={{ ["--d" as string]: `${i * 140}ms` }} cx={x} cy="17" r="1.7" />
        ))}
      </g>
    </Svg>
  );
}

/** Dated instant photo — honest, timestamped images. */
export function PhotoGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={14} />
      <g transform="rotate(-7 24 24)">
        <g className="g-tilt">
          <Plate>
            <rect x="10" y="6" width="28" height="34" rx="2" fill="var(--g-terra-soft)" />
          </Plate>
          <g {...INK}>
            <rect x="10" y="6" width="28" height="34" rx="2" fill="var(--g-paper)" />
            <rect x="13" y="9" width="22" height="20" rx="1" fill="var(--g-water-soft)" strokeWidth="1.2" />
          </g>
          <circle cx="29.5" cy="14" r="2.6" fill="var(--g-gold)" />
          <path d="M13.6 28.4l6.4-8 4.2 4.6 3.4-3.4 6.8 6.8z" fill="var(--g-green)" stroke="var(--g-ink)" strokeWidth="1" strokeLinejoin="round" />
          <text x="24" y="36.6" textAnchor="middle" fontSize="5" fontWeight="700" letterSpacing="0.4" fill="var(--g-terra)" style={{ fontFamily: "ui-monospace, monospace" }}>
            DATED ✓
          </text>
        </g>
      </g>
    </Svg>
  );
}

export function CameraGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <path className="g-flash" d="M36 3l1.2 3.4L40.5 5l-2 3 3 1.6-3.4.6.4 3.5-2.6-2.4-2.6 2.4.4-3.5-3.4-.6 3-1.6-2-3 3.3 1.4z" fill="var(--g-gold)" />
      <Plate>
        <rect x="5" y="14" width="38" height="25" rx="4.5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M16 14l2.4-4.5h11.2L32 14" fill="var(--g-paper)" />
        <rect x="5" y="14" width="38" height="25" rx="4.5" fill="var(--g-paper)" />
        <path d="M5 20h9.5M33.5 20H43" strokeWidth="1.2" />
        <circle cx="24" cy="26.5" r="8.5" fill="var(--g-terra)" />
        <circle cx="24" cy="26.5" r="4.6" fill="var(--g-water-soft)" />
        <rect x="35" y="16.5" width="4.5" height="2" rx="1" fill="var(--g-gold)" strokeWidth="1" />
      </g>
      <path d="M21.8 24.6a2.6 2.6 0 0 1 2.6-1.4" fill="none" stroke="var(--g-paper)" strokeWidth="1.3" strokeLinecap="round" />
    </Svg>
  );
}

/** A balance — fairness, no discriminatory filters. */
export function ScaleGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={10} />
      <g {...INK}>
        <path d="M24 10v29M16 40h16" strokeWidth="2" />
      </g>
      <g className="g-beam">
        <g {...INK}>
          <path d="M8 14h32" strokeWidth="2" />
          <path d="M8 14l-4.5 11M8 14l4.5 11M40 14l-4.5 11M40 14l4.5 11" strokeWidth="1" />
          <path d="M2.5 25h11a5.5 5.5 0 0 1-11 0zM34.5 25h11a5.5 5.5 0 0 1-11 0z" fill="var(--g-gold)" />
        </g>
      </g>
      <circle cx="24" cy="9" r="2.6" fill="var(--g-terra)" stroke="var(--g-ink)" strokeWidth="1.4" />
    </Svg>
  );
}

/** Funnel with candidates dropping through — dealbreakers filter first. */
export function FilterGlyph(p: Base) {
  return (
    <Svg {...p}>
      <g>
        <circle className="g-fall" style={{ ["--d" as string]: "0ms" }} cx="17" cy="5" r="2.4" fill="var(--g-green)" />
        <circle className="g-fall" style={{ ["--d" as string]: "140ms" }} cx="25" cy="4" r="2.4" fill="var(--g-gold)" />
        <circle cx="38" cy="7" r="3.2" fill="var(--g-red)" />
        <path d="M36.6 5.6l2.8 2.8M39.4 5.6l-2.8 2.8" stroke="var(--g-paper)" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <Plate>
        <path d="M7 11h34L28 26v12l-8 4V26z" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M7 11h34L28 26v12l-8 4V26z" fill="var(--g-paper)" />
        <path d="M10.5 15h27" strokeWidth="1" opacity="0.4" />
        <path d="M20 30h8" stroke="var(--g-terra)" />
      </g>
    </Svg>
  );
}

/** Ring gauge with a real percentage. */
export function MatchGlyph({ pct = 90, ...p }: Base & { pct?: number }) {
  return (
    <Svg {...p}>
      <Plate>
        <circle cx="24" cy="24" r="17" fill="var(--g-green-soft)" />
      </Plate>
      <circle cx="24" cy="24" r="17" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.7" />
      <circle cx="24" cy="24" r="13" fill="none" stroke="var(--g-ink)" strokeOpacity="0.08" strokeWidth="4" />
      <circle className="g-arc" style={{ ["--pct" as string]: pct }} cx="24" cy="24" r="13" fill="none" stroke="var(--g-green)" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} transform="rotate(-90 24 24)" />
      <text x="23.2" y="27.6" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--g-ink)" style={{ fontFamily: "var(--font-sans)", fontVariantNumeric: "tabular-nums" }}>
        {pct}
      </text>
      <text x="31.6" y="27.6" textAnchor="middle" fontSize="5" fontWeight="800" fill="var(--g-green)" style={{ fontFamily: "var(--font-sans)" }}>
        %
      </text>
    </Svg>
  );
}

/** Three weighted sliders. */
export function SlidersGlyph(p: Base) {
  const rows: [number, number, string][] = [[13, 30, "var(--g-terra)"], [24, 18, "var(--g-gold)"], [35, 34, "var(--g-green)"]];
  return (
    <Svg {...p}>
      <Plate>
        <rect x="5" y="6" width="38" height="36" rx="6" fill="var(--g-terra-soft)" />
      </Plate>
      <rect x="5" y="6" width="38" height="36" rx="6" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.7" />
      {rows.map(([y, x, c], i) => (
        <g key={y}>
          <path d={`M11 ${y}h26`} stroke="var(--g-ink)" strokeOpacity="0.15" strokeWidth="2.6" strokeLinecap="round" />
          <path d={`M11 ${y}H${x}`} stroke={c} strokeWidth="2.6" strokeLinecap="round" />
          <circle className="g-knob" style={{ ["--d" as string]: `${i * 90}ms` }} cx={x} cy={y} r="3.4" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.5" />
        </g>
      ))}
    </Svg>
  );
}

/** Wallet; `blocked` strikes it out (no token payments). */
export function WalletGlyph({ blocked = false, ...p }: Base & { blocked?: boolean }) {
  return (
    <Svg {...p}>
      <Shadow />
      <g className="g-note">
        <path d="M11 15l17-8 5 8" fill="var(--g-green-soft)" stroke="var(--g-ink)" strokeWidth="1.4" strokeLinejoin="round" />
      </g>
      <Plate>
        <rect x="6" y="14" width="34" height="25" rx="4" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="6" y="14" width="34" height="25" rx="4" fill="var(--g-terra)" />
        <path d="M31 22h11v10H31a5 5 0 0 1 0-10z" fill="var(--g-paper)" />
        <circle cx="32" cy="27" r="1.6" fill="var(--g-gold)" strokeWidth="1" />
        <path d="M10 18.5h14" stroke="var(--g-paper)" strokeWidth="1.1" opacity="0.6" />
      </g>
      {blocked && (
        <>
          <path d="M7 41L41 7" stroke="var(--g-paper)" strokeWidth="6" strokeLinecap="round" />
          <path d="M7 41L41 7" stroke="var(--g-red)" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

export function PersonCheckGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={14} cy={41} />
      <g {...INK}>
        <path d="M7 40a13 13 0 0 1 26 0z" fill="var(--g-terra)" />
        <circle cx="20" cy="18" r="7.4" fill="var(--g-terra-soft)" />
        <path d="M13.4 15.6c2.6-5 10.4-5.4 13.2-.6" strokeWidth="1.3" />
      </g>
      <g className="g-pop">
        <circle cx="36" cy="29" r="7.5" fill="var(--g-green)" stroke="var(--g-paper)" strokeWidth="1.6" />
        <path d="M32.8 29.2l2.2 2.2 4.2-4.6" fill="none" stroke="var(--g-paper)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Svg>
  );
}

/* ───────────────────────── workspaces ───────────────────────── */

export function LaptopGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={19} cy={41} />
      <Plate>
        <rect x="9" y="9" width="30" height="21" rx="2.5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="9" y="9" width="30" height="21" rx="2.5" fill="var(--g-paper)" />
        <rect x="12" y="12" width="24" height="15" rx="1" fill="var(--g-water-soft)" strokeWidth="1.1" />
        <path d="M4 33h40l-2.5 5h-35z" fill="var(--g-paper)" />
        <path d="M20 35.5h8" strokeWidth="1.2" />
      </g>
      <path d="M15 16.5h8M15 20h12M15 23.5h5" stroke="var(--g-terra)" strokeWidth="1.3" strokeLinecap="round" />
      <rect className="g-cursor" x="21.5" y="22.3" width="1.4" height="2.6" fill="var(--g-ink)" />
    </Svg>
  );
}

export function DoorGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <g {...INK}>
        <path d="M12 41V6h24v35" fill="var(--g-ink)" fillOpacity="0.85" />
        <path d="M6 41h36" />
      </g>
      <g className="g-door">
        <Plate>
          <rect x="12" y="6" width="24" height="35" fill="var(--g-wood)" />
        </Plate>
        <g {...INK}>
          <rect x="12" y="6" width="24" height="35" fill="var(--g-wood-soft)" />
          <rect x="16" y="10" width="16" height="11" rx="1" strokeWidth="1.1" opacity="0.6" />
          <rect x="16" y="25" width="16" height="12" rx="1" strokeWidth="1.1" opacity="0.6" />
          <rect x="18.5" y="13" width="11" height="4.5" rx="1" fill="var(--g-paper)" strokeWidth="1" />
          <circle cx="31" cy="24" r="1.7" fill="var(--g-gold)" strokeWidth="1.1" />
        </g>
      </g>
    </Svg>
  );
}

/** Router with signal arcs that light up in turn on hover. */
export function WifiGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <g fill="none" stroke="var(--g-terra)" strokeWidth="2.2" strokeLinecap="round">
        {[5, 9.5, 14].map((r, i) => (
          <path key={r} className="g-arc-lit" style={{ ["--d" as string]: `${i * 120}ms` }} d={`M${24 - r * 0.8} ${23 - r * 0.6}A${r} ${r} 0 0 1 ${24 + r * 0.8} ${23 - r * 0.6}`} />
        ))}
      </g>
      <circle cx="24" cy="23.5" r="1.8" fill="var(--g-terra)" />
      <Plate>
        <rect x="7" y="29" width="34" height="10" rx="3" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M11 29l-1.5-6M37 29l1.5-6" strokeWidth="1.6" />
        <rect x="7" y="29" width="34" height="10" rx="3" fill="var(--g-paper)" />
      </g>
      {[12, 16, 20].map((x, i) => (
        <circle key={x} cx={x} cy="34" r="1.2" fill={i === 2 ? "var(--g-gold)" : "var(--g-green)"} />
      ))}
      <path d="M27 34h9" stroke="var(--g-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
    </Svg>
  );
}

/** Steel filter-coffee tumbler and davara, with steam. */
export function KaapiGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={17} />
      <g fill="none" stroke="var(--g-ink)" strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round">
        <path className="g-steam" style={{ ["--d" as string]: "0ms" }} d="M20 11c-2-2 2-3 0-5.5" />
        <path className="g-steam" style={{ ["--d" as string]: "200ms" }} d="M25 10c-2-2 2-3 0-5.5" />
        <path className="g-steam" style={{ ["--d" as string]: "100ms" }} d="M30 11c-2-2 2-3 0-5.5" />
      </g>
      <Plate>
        <path d="M5 33h38l-4 7H9z" fill="var(--g-wood-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M15.5 14h17l-2.5 21h-12z" fill="var(--g-steel)" />
        <ellipse cx="24" cy="14" rx="8.5" ry="2.4" fill="var(--g-wood-soft)" />
        <path d="M19.4 18.5l1.3 13" stroke="var(--g-paper)" strokeWidth="1.6" opacity="0.9" />
        <path d="M5 33h38l-4 7H9z" fill="var(--g-steel)" />
        <path d="M4 33h40" strokeWidth="2" />
        <path d="M11 36.5h26" stroke="var(--g-paper)" strokeWidth="1.2" opacity="0.8" />
      </g>
    </Svg>
  );
}

export function PrinterGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow />
      <g {...INK}>
        <path d="M14 18V7h20v11" fill="var(--g-paper)" />
        <path d="M17.5 11h13M17.5 14h9" strokeWidth="1" opacity="0.4" />
      </g>
      <Plate>
        <rect x="6" y="17" width="36" height="15" rx="3.5" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="6" y="17" width="36" height="15" rx="3.5" fill="var(--g-terra)" />
        <path d="M12 27.5h24" stroke="var(--g-ink)" strokeWidth="2.4" />
      </g>
      <circle cx="36" cy="21.8" r="1.4" fill="var(--g-green)" stroke="var(--g-paper)" strokeWidth="0.8" />
      <g className="g-out">
        <g {...INK}>
          <path d="M14 28h20v13H14z" fill="var(--g-paper)" />
          <path d="M17.5 32h13M17.5 35.5h10" strokeWidth="1" opacity="0.45" />
        </g>
      </g>
    </Svg>
  );
}

export function ParkingGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={9} />
      <path d="M24 30v12" stroke="var(--g-ink)" strokeWidth="2.4" strokeLinecap="round" />
      <g className="g-sway">
        <Plate>
          <rect x="11" y="4" width="26" height="26" rx="6" fill="var(--g-water-soft)" />
        </Plate>
        <rect x="11" y="4" width="26" height="26" rx="6" fill="#2f6fd6" stroke="var(--g-ink)" strokeWidth="1.7" />
        <rect x="13.5" y="6.5" width="21" height="21" rx="4" fill="none" stroke="#fff" strokeWidth="1" opacity="0.6" />
        <text x="24.4" y="23.4" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff" style={{ fontFamily: "var(--font-sans)" }}>
          P
        </text>
      </g>
    </Svg>
  );
}

/** Glass phone booth with someone on a call. */
export function BoothGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={13} />
      <Plate>
        <rect x="12" y="5" width="24" height="36" rx="4" fill="var(--g-terra-soft)" />
      </Plate>
      <g {...INK}>
        <rect x="12" y="5" width="24" height="36" rx="4" fill="var(--g-paper)" />
        <rect x="15" y="10" width="18" height="27" rx="2" fill="var(--g-water-soft)" strokeWidth="1.2" />
        <path d="M17 37a7 7 0 0 1 14 0" fill="var(--g-terra)" strokeWidth="1.3" />
        <circle cx="24" cy="24.5" r="4.2" fill="var(--g-terra-soft)" strokeWidth="1.3" />
        <path d="M27.5 23.5l2 1.5-1 3" stroke="var(--g-ink)" strokeWidth="1.3" />
        <path d="M18 7.5h12" strokeWidth="1" />
      </g>
      <g fill="none" stroke="var(--g-terra)" strokeWidth="1.3" strokeLinecap="round">
        <path className="g-arc-lit" d="M31 15.5a3 3 0 0 1 0 4" />
        <path className="g-arc-lit" style={{ ["--d" as string]: "120ms" }} d="M33.5 13.5a6 6 0 0 1 0 8" />
      </g>
    </Svg>
  );
}

export function ExtinguisherGlyph(p: Base) {
  return (
    <Svg {...p}>
      <Shadow rx={10} />
      <Plate>
        <rect x="17" y="14" width="15" height="27" rx="6" fill="var(--g-red-soft)" />
      </Plate>
      <g {...INK}>
        <path d="M20 14v-3h9v3M17 8.5h15M29 8.5l6-2" />
        <path d="M17 12c-4 1-6 5-6 10" strokeWidth="1.5" />
        <rect x="17" y="14" width="15" height="27" rx="6" fill="var(--g-red)" />
        <rect x="17" y="24" width="15" height="9" fill="var(--g-paper)" strokeWidth="1.2" />
        <path d="M20.5 27.5h8M20.5 30h5" strokeWidth="0.9" opacity="0.5" />
      </g>
      <path d="M20.5 17.5v4" stroke="var(--g-paper)" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </Svg>
  );
}

/* ───────────────────────── locality ───────────────────────── */

/** Half-dial AQI gauge with the needle at the real reading (0–200). */
export function AqiGlyph({ aqi, ...p }: Base & { aqi: number }) {
  const v = Math.max(0, Math.min(aqi, 200));
  const ang = -90 + (v / 200) * 180;
  const seg = (a0: number, a1: number, c: string) => {
    const r = 16;
    const p0 = [24 + r * Math.cos(((a0 - 180) * Math.PI) / 180), 31 + r * Math.sin(((a0 - 180) * Math.PI) / 180)];
    const p1 = [24 + r * Math.cos(((a1 - 180) * Math.PI) / 180), 31 + r * Math.sin(((a1 - 180) * Math.PI) / 180)];
    return <path key={c} d={`M${p0[0]!.toFixed(2)} ${p0[1]!.toFixed(2)}A${r} ${r} 0 0 1 ${p1[0]!.toFixed(2)} ${p1[1]!.toFixed(2)}`} fill="none" stroke={c} strokeWidth="4.5" />;
  };
  return (
    <Svg {...p}>
      <Plate>
        <path d="M4 33a20 20 0 0 1 40 0z" fill="var(--g-green-soft)" />
      </Plate>
      <path d="M4 33a20 20 0 0 1 40 0z" fill="var(--g-paper)" stroke="var(--g-ink)" strokeWidth="1.7" strokeLinejoin="round" />
      {seg(4, 45, "var(--g-green)")}
      {seg(47, 90, "var(--g-gold)")}
      {seg(92, 135, "#e07b2c")}
      {seg(137, 176, "var(--g-red)")}
      <g transform={`rotate(${ang.toFixed(1)} 24 31)`}>
        <g className="g-gauge-needle">
          <path d="M24 16.5l1.8 14.5h-3.6z" fill="var(--g-ink)" />
        </g>
      </g>
      <circle cx="24" cy="31" r="2.6" fill="var(--g-ink)" />
      <path d="M4 33h40" stroke="var(--g-ink)" strokeWidth="1.7" strokeLinecap="round" />
      <text x="24" y="41.5" textAnchor="middle" fontSize="6" fontWeight="800" fill="var(--g-ink)" opacity="0.7" style={{ fontFamily: "var(--font-sans)", fontVariantNumeric: "tabular-nums" }}>
        {Math.round(aqi)}
      </text>
    </Svg>
  );
}
