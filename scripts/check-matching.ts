/** Sanity check: distribution of compatibility scores for the demo seeker against seeded flatmates. */
import { generateSeed, DEMO } from "../lib/seed/generate";
import { scoreMatch } from "../lib/matching/score";

const data = generateSeed();
const me = data.profiles.find((p) => p.email === DEMO.seeker.email)!;
const mine = data.lifestyle_profiles.find((l) => l.user_id === me.id)!;
const res = data.lifestyle_profiles.filter((l) => l.user_id !== me.id).map((l) => ({ id: l.user_id, ...scoreMatch(mine, l) }));
const ok = res.filter((r) => !r.blocked);
const buckets = [95, 90, 85, 80, 70, 60];
console.log(`candidates ${res.length}, not blocked ${ok.length}`);
for (const b of buckets) console.log(`≥${b}: ${ok.filter((r) => r.score >= b).length}`);
const reasons = res.filter((r) => r.blocked).reduce<Record<string, number>>((a, r) => ((a[r.blockReason!] = (a[r.blockReason!] ?? 0) + 1), a), {});
console.log("block reasons", reasons);
console.log("top", ok.sort((a, b) => b.score - a.score).slice(0, 3).map((r) => [r.score, r.reasons.join(" | ")]));
