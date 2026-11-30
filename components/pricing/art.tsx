import type { TierId } from "@/lib/pricing";

/**
 * Hand-built scenes for the pricing cards. One per tier, each in the material of its card:
 *  free → ink line-work on warm paper · plus → cream & gold on terracotta · pro → gold on night.
 * Pure SVG, no assets. Motion is CSS (see .pr-* in globals.css) and switches off for reduced-motion.
 */

/** Doorway at morning — "just look around". */
function Doorway() {
  return (
    <svg viewBox="0 0 320 170" className="h-full w-full" aria-hidden>
      {/* sun + rays */}
      <g className="pr-breathe" style={{ transformOrigin: "248px 56px" }}>
        <circle cx="248" cy="56" r="30" fill="#f4cdb8" />
        <circle cx="248" cy="56" r="19" fill="#e8a317" opacity=".9" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={248 + Math.cos(a) * 38} y1={56 + Math.sin(a) * 38} x2={248 + Math.cos(a) * 46} y2={56 + Math.sin(a) * 46} stroke="#e8a317" strokeWidth="2.4" strokeLinecap="round" />;
        })}
      </g>
      {/* far hills */}
      <path d="M0 132c40-24 78-26 118-8s86 18 132-6 50-8 70 4v48H0z" fill="#ece5da" />
      {/* light spill from the door */}
      <path d="M150 140h96l22 30h-148z" fill="#f9e3a6" opacity=".55" />
      {/* wall */}
      <rect x="64" y="42" width="130" height="102" rx="3" fill="#fffdf9" stroke="#2a211c" strokeWidth="2.4" />
      {/* doorway */}
      <path d="M96 144v-58a33 33 0 0 1 66 0v58z" fill="#c9603a" stroke="#2a211c" strokeWidth="2.4" />
      <path d="M104 144v-56a25 25 0 0 1 50 0v56z" fill="#9e4320" opacity=".35" />
      <circle cx="146" cy="116" r="3.2" fill="#fbe5b1" stroke="#2a211c" strokeWidth="1.6" />
      {/* window */}
      <rect x="166" y="62" width="20" height="24" rx="2" fill="#cfe3f7" stroke="#2a211c" strokeWidth="2" />
      <path d="M176 62v24M166 74h20" stroke="#2a211c" strokeWidth="1.6" />
      {/* step */}
      <rect x="86" y="144" width="86" height="7" rx="1.5" fill="#cfd4da" stroke="#2a211c" strokeWidth="2" />
      {/* plant */}
      <g className="pr-sway" style={{ transformOrigin: "212px 144px" }}>
        <path d="M212 144c-6-14-4-26 2-34M212 144c6-12 12-18 20-20M212 144c-2-10 2-20 8-28" stroke="#2f8a5f" strokeWidth="3" strokeLinecap="round" fill="none" />
        <ellipse cx="214" cy="108" rx="5" ry="8" fill="#2f8a5f" transform="rotate(-18 214 108)" />
        <ellipse cx="233" cy="120" rx="5" ry="8" fill="#2f8a5f" transform="rotate(48 233 120)" />
        <ellipse cx="221" cy="114" rx="4.5" ry="7" fill="#cde8d9" stroke="#2f8a5f" strokeWidth="1.4" transform="rotate(14 221 114)" />
      </g>
      <path d="M202 144h22l-3 18h-16z" fill="#b87a45" stroke="#2a211c" strokeWidth="2" strokeLinejoin="round" />
      <line x1="40" y1="151" x2="296" y2="151" stroke="#2a211c" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/** A house whose door glows, and a key that has just arrived. */
function HouseKey() {
  return (
    <svg viewBox="0 0 320 170" className="h-full w-full" aria-hidden>
      {/* soft glow */}
      <circle cx="150" cy="104" r="78" fill="url(#hk-glow)" />
      <defs>
        <radialGradient id="hk-glow">
          <stop offset="0" stopColor="#ffe3a6" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe3a6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* orbit */}
      <ellipse cx="150" cy="96" rx="118" ry="52" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" strokeDasharray="2 7" strokeLinecap="round" />
      {/* house */}
      <path d="M86 96 150 44l64 52" fill="none" stroke="#fff7ea" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M100 88v62h100V88" fill="#fff7ea" fillOpacity=".12" stroke="#fff7ea" strokeWidth="4" strokeLinejoin="round" />
      {/* chimney */}
      <path d="M186 64V48h14v28" fill="none" stroke="#fff7ea" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      {/* door */}
      <path d="M131 150v-30a19 19 0 0 1 38 0v30z" fill="#fbd76f" />
      <path d="M131 150v-30a19 19 0 0 1 38 0v30" fill="none" stroke="#fff7ea" strokeWidth="4" strokeLinecap="round" />
      <circle cx="161" cy="132" r="2.6" fill="#a7461f" />
      {/* windows */}
      <rect x="108" y="102" width="16" height="16" rx="2" fill="#fbd76f" opacity=".9" />
      <rect x="176" y="102" width="16" height="16" rx="2" fill="#fbd76f" opacity=".9" />
      {/* ground */}
      <line x1="48" y1="150" x2="262" y2="150" stroke="#fff7ea" strokeWidth="4" strokeLinecap="round" />
      {/* key */}
      <g className="pr-float" style={{ transformOrigin: "254px 70px" }}>
        <g transform="translate(232 42) rotate(28 22 22)">
          <circle cx="12" cy="22" r="12" fill="#fbd76f" stroke="#fff7ea" strokeWidth="3" />
          <circle cx="12" cy="22" r="4.5" fill="#c2562f" />
          <path d="M24 22h42M52 22v12M62 22v9" stroke="#fff7ea" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      </g>
      {/* sparks */}
      {[
        [66, 52, 5],
        [262, 128, 4],
        [34, 104, 3],
        [226, 30, 3],
      ].map(([x, y, r], i) => (
        <path key={i} className="pr-twinkle" style={{ animationDelay: `${i * 0.6}s`, transformOrigin: `${x}px ${y}px` }} d={`M${x} ${y! - r! * 2}Q${x} ${y} ${x! + r! * 2} ${y}Q${x} ${y} ${x} ${y! + r! * 2}Q${x} ${y} ${x! - r! * 2} ${y}Q${x} ${y} ${x} ${y! - r! * 2}z`} fill="#fff7ea" />
      ))}
    </svg>
  );
}

/** A skyline at dusk, a few lit windows, a moon. */
function Skyline() {
  const buildings = [
    { x: 24, w: 36, h: 62 },
    { x: 64, w: 30, h: 88 },
    { x: 98, w: 44, h: 54 },
    { x: 146, w: 36, h: 118 },
    { x: 186, w: 40, h: 76 },
    { x: 230, w: 30, h: 98 },
    { x: 264, w: 34, h: 58 },
  ];
  const base = 156;
  return (
    <svg viewBox="0 0 320 170" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="sk-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f6dc9a" />
          <stop offset="1" stopColor="#c8921b" />
        </linearGradient>
        <linearGradient id="sk-bld" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2a2f38" />
          <stop offset="1" stopColor="#191d24" />
        </linearGradient>
      </defs>
      {/* moon */}
      <g className="pr-breathe" style={{ transformOrigin: "262px 38px" }}>
        <circle cx="262" cy="38" r="22" fill="url(#sk-gold)" />
        <circle cx="272" cy="31" r="19" fill="#14171c" />
      </g>
      {/* stars */}
      {[
        [40, 28, 1.8],
        [86, 14, 1.4],
        [128, 36, 2],
        [176, 18, 1.5],
        [214, 40, 1.4],
        [58, 56, 1.2],
        [300, 74, 1.4],
      ].map(([x, y, r], i) => (
        <circle key={i} className="pr-twinkle" style={{ animationDelay: `${i * 0.45}s` }} cx={x} cy={y} r={r} fill="#f6dc9a" />
      ))}
      {/* buildings */}
      {buildings.map((b, bi) => {
        const top = base - b.h;
        const cols = Math.max(2, Math.floor((b.w - 8) / 11));
        const rows = Math.floor((b.h - 12) / 14);
        return (
          <g key={bi}>
            <rect x={b.x} y={top} width={b.w} height={b.h} rx="2" fill="url(#sk-bld)" stroke="#f6dc9a" strokeOpacity=".35" strokeWidth="1.2" />
            {Array.from({ length: rows * cols }).map((_, i) => {
              const c = i % cols;
              const r = Math.floor(i / cols);
              const lit = (bi * 7 + c * 3 + r * 5) % 4 !== 0;
              return <rect key={i} x={b.x + 6 + c * 11} y={top + 8 + r * 14} width="6" height="8" rx="1" fill={lit ? "#f6dc9a" : "#3a404b"} opacity={lit ? 0.92 : 1} />;
            })}
          </g>
        );
      })}
      {/* tower antenna on the tallest */}
      <path d="M164 38V18" stroke="#f6dc9a" strokeWidth="2" strokeLinecap="round" />
      <circle className="pr-blink" cx="164" cy="16" r="2.6" fill="#ff7a59" />
      <line x1="10" y1={base} x2="310" y2={base} stroke="#f6dc9a" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function TierArt({ tier }: { tier: TierId }) {
  return tier === "free" ? <Doorway /> : tier === "plus" ? <HouseKey /> : <Skyline />;
}
