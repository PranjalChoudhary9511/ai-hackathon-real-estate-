import { z } from "zod";
import type { LifestyleProfile, Traits } from "@/lib/types";

/* ───────── option lists (shared by form, chat tool and scripted interviewer) ───────── */
export const OPT = {
  gender: [
    ["woman", "Woman"],
    ["man", "Man"],
    ["nonbinary", "Non-binary"],
  ],
  occupation: [
    ["student", "Student"],
    ["working", "Working professional"],
    ["freelancer", "Freelancer"],
    ["founder", "Founder"],
  ],
  work_mode: [
    ["office", "Office every day"],
    ["hybrid", "Hybrid"],
    ["remote", "Fully remote"],
  ],
  diet: [
    ["veg", "Vegetarian"],
    ["eggetarian", "Eggetarian"],
    ["nonveg", "Non-vegetarian"],
    ["jain", "Jain"],
    ["vegan", "Vegan"],
  ],
  cooking: [
    ["daily", "Cook daily"],
    ["sometimes", "Sometimes"],
    ["never", "Never — Swiggy life"],
  ],
  smoking: [
    ["no", "Don't smoke"],
    ["outside", "Only outside"],
    ["yes", "Smoke"],
  ],
  drinking: [
    ["no", "Don't drink"],
    ["social", "Socially"],
    ["regular", "Regularly"],
  ],
  sleep: [
    ["early", "Early bird"],
    ["flexible", "Flexible"],
    ["late", "Night owl"],
  ],
  guests: [
    ["rarely", "Rarely"],
    ["sometimes", "Sometimes"],
    ["often", "Often"],
  ],
  pets: [
    ["have", "I have a pet"],
    ["love", "Love pets"],
    ["ok", "Okay with pets"],
    ["no", "No pets please"],
  ],
  fitness: [
    ["daily", "Daily"],
    ["sometimes", "Sometimes"],
    ["never", "Rarely"],
  ],
  room_type: [
    ["private", "Private room"],
    ["shared", "Shared room"],
    ["either", "Either"],
  ],
  furnishing: [
    ["furnished", "Furnished"],
    ["semi", "Semi-furnished"],
    ["unfurnished", "Unfurnished"],
    ["any", "Any"],
  ],
  flatmate_gender: [
    ["any", "Anyone"],
    ["women", "Women only"],
    ["men", "Men only"],
  ],
} as const;

export const LANGUAGES = ["English", "Hindi", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi", "Bengali", "Gujarati", "Punjabi", "Urdu", "Odia"];
export const HOBBIES = ["Running", "Cooking", "Board games", "Trekking", "Reading", "Gaming", "Yoga", "Music", "Photography", "Cycling", "Badminton", "Painting", "Stand-up comedy", "Cricket", "Football", "Dancing", "Theatre", "Coffee", "Podcasts", "Gardening"];
export const FESTIVALS = ["Diwali", "Eid", "Christmas", "Onam", "Pongal", "Ugadi", "Durga Puja", "Holi", "Ganesh Chaturthi", "Baisakhi"];

const vals = <T extends readonly (readonly [string, string])[]>(o: T) => o.map((x) => x[0]) as unknown as [T[number][0], ...T[number][0][]];

/* ───────── the patch schema (every field optional / nullable) ───────── */
export const ProfilePatch = z
  .object({
    gender: z.enum(vals(OPT.gender)).nullish(),
    age: z.number().int().min(16).max(90).nullish(),
    occupation: z.enum(vals(OPT.occupation)).nullish(),
    company_or_college: z.string().max(80).nullish(),
    work_mode: z.enum(vals(OPT.work_mode)).nullish(),
    diet: z.enum(vals(OPT.diet)).nullish(),
    cooking: z.enum(vals(OPT.cooking)).nullish(),
    smoking: z.enum(vals(OPT.smoking)).nullish(),
    drinking: z.enum(vals(OPT.drinking)).nullish(),
    sleep: z.enum(vals(OPT.sleep)).nullish(),
    cleanliness: z.number().int().min(1).max(5).nullish(),
    guests: z.enum(vals(OPT.guests)).nullish(),
    noise: z.number().int().min(1).max(5).nullish(),
    social: z.number().int().min(1).max(5).nullish(),
    pets: z.enum(vals(OPT.pets)).nullish(),
    fitness: z.enum(vals(OPT.fitness)).nullish(),
    wfh_needs_quiet: z.boolean().nullish(),
    room_type: z.enum(vals(OPT.room_type)).nullish(),
    furnishing: z.enum(vals(OPT.furnishing)).nullish(),
    languages: z.array(z.string().max(30)).max(12).nullish(),
    hobbies: z.array(z.string().max(30)).max(15).nullish(),
    festivals: z.array(z.string().max(30)).max(10).nullish(),
    prayer_space: z.boolean().nullish(),
    commute_locality: z.string().max(60).nullish(), // locality slug
    budget_min: z.number().int().min(0).max(500000).nullish(),
    budget_max: z.number().int().min(0).max(500000).nullish(),
    preferred_localities: z.array(z.string().max(60)).max(10).nullish(),
    move_in_date: z.string().max(20).nullish(),
    flatmate_gender: z.enum(vals(OPT.flatmate_gender)).nullish(),
    no_smokers: z.boolean().nullish(),
    no_pets: z.boolean().nullish(),
    veg_kitchen: z.boolean().nullish(),
    no_drinking: z.boolean().nullish(),
    women_only: z.boolean().nullish(),
    looking_for_flatmate: z.boolean().nullish(),
    bio: z.string().max(400).nullish(),
  })
  .strict();
export type ProfilePatch = z.infer<typeof ProfilePatch>;

/* ───────── flat form state ↔ LifestyleProfile ───────── */
export type FormState = {
  traits: Traits;
  dealbreakers: LifestyleProfile["dealbreakers"];
  budget_min: number;
  budget_max: number;
  preferred_localities: string[];
  move_in_date: string | null;
  looking_for_flatmate: boolean;
  women_only: boolean;
  bio: string;
  photos: string[];
  commute_locality: string | null;
};

const TRAIT_KEYS = [
  "gender", "age", "occupation", "company_or_college", "work_mode", "diet", "cooking", "smoking", "drinking", "sleep", "cleanliness",
  "guests", "noise", "social", "pets", "fitness", "wfh_needs_quiet", "room_type", "furnishing", "languages", "hobbies", "festivals", "prayer_space",
] as const;
const DEAL_KEYS = ["flatmate_gender", "no_smokers", "no_pets", "veg_kitchen", "no_drinking"] as const;

export function emptyForm(): FormState {
  return { traits: {}, dealbreakers: { flatmate_gender: "any" }, budget_min: 10000, budget_max: 25000, preferred_localities: [], move_in_date: null, looking_for_flatmate: true, women_only: false, bio: "", photos: [], commute_locality: null };
}

export function fromProfile(p: LifestyleProfile | null, commuteSlug: string | null = null): FormState {
  if (!p) return emptyForm();
  return {
    traits: { ...p.traits },
    dealbreakers: { flatmate_gender: "any", ...p.dealbreakers },
    budget_min: p.budget_min,
    budget_max: p.budget_max,
    preferred_localities: p.preferred_localities ?? [],
    move_in_date: p.move_in_date,
    looking_for_flatmate: p.looking_for_flatmate,
    women_only: p.women_only,
    bio: p.bio ?? "",
    photos: p.photos ?? [],
    commute_locality: commuteSlug,
  };
}

/** Apply a (validated) patch to form state; returns new state + list of changed field keys. */
export function applyPatch(s: FormState, patch: ProfilePatch): { state: FormState; changed: string[] } {
  const next: FormState = { ...s, traits: { ...s.traits }, dealbreakers: { ...s.dealbreakers } };
  const changed: string[] = [];
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined) continue;
    if ((TRAIT_KEYS as readonly string[]).includes(k)) {
      if (Array.isArray(v)) {
        const prev = (next.traits[k] as string[] | undefined) ?? [];
        (next.traits as Record<string, unknown>)[k] = [...new Set([...prev, ...(v as string[])])];
      } else (next.traits as Record<string, unknown>)[k] = v;
    } else if ((DEAL_KEYS as readonly string[]).includes(k)) (next.dealbreakers as Record<string, unknown>)[k] = v;
    else if (k === "preferred_localities") next.preferred_localities = [...new Set([...next.preferred_localities, ...(v as string[])])];
    else (next as unknown as Record<string, unknown>)[k] = v;
    changed.push(k);
  }
  if (next.budget_max < next.budget_min) next.budget_max = next.budget_min;
  return { state: next, changed };
}

/** Completeness 0..100 over the fields that actually drive matching. */
export function completeness(s: FormState): number {
  const t = s.traits;
  const checks = [
    t.gender, t.age, t.occupation, t.work_mode, t.diet, t.cooking, t.smoking, t.drinking, t.sleep, t.cleanliness, t.guests, t.noise, t.social, t.pets,
    t.languages?.length, t.hobbies?.length, t.room_type, s.budget_max > 0, s.preferred_localities.length, s.move_in_date, s.dealbreakers.flatmate_gender,
    s.bio.trim().length > 20, s.photos.length || null, t.company_or_college, t.fitness,
  ];
  return Math.round((checks.filter((c) => c !== undefined && c !== null && c !== "" && c !== false && c !== 0).length / checks.length) * 100);
}

/* ───────── scripted interviewer question bank (offline mode) ───────── */
export interface Question {
  id: string;
  ask: string;
  chips: string[];
  parse: (answer: string) => ProfilePatch | null;
  done: (s: FormState) => boolean;
}

const pick = <const T extends string>(a: string, map: readonly (readonly [RegExp, T])[]): T | null => {
  for (const [re, v] of map) if (re.test(a)) return v;
  return null;
};
const yes = (a: string) => /\b(yes|yeah|yep|sure|ok|okay|haan|ha|definitely|of course|y)\b/i.test(a);
const no = (a: string) => /\b(no|nope|nah|never|not really|nahi|n)\b/i.test(a);
const num = (a: string) => {
  const m = a.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|l|lakh)?/i);
  if (!m) return null;
  let n = Number(m[1]);
  if (/k/i.test(m[2] ?? "")) n *= 1000;
  if (/l/i.test(m[2] ?? "")) n *= 100000;
  return n;
};

export function buildQuestions(localities: { slug: string; name: string }[]): Question[] {
  const findLocs = (a: string) => localities.filter((l) => a.toLowerCase().includes(l.name.toLowerCase()) || a.toLowerCase().includes(l.slug.replace(/-/g, " "))).map((l) => l.slug);
  return [
    {
      id: "gender",
      ask: "Let's start simple — how do you identify? (Totally optional; it only helps with flatmate preferences.)",
      chips: ["Woman", "Man", "Non-binary", "Skip"],
      parse: (a) => ({ gender: pick(a, [[/non[- ]?binary|nb/i, "nonbinary"], [/wom|female|girl|she/i, "woman"], [/\bman\b|male|guy|he\b/i, "man"]]) }),
      done: (s) => !!s.traits.gender,
    },
    {
      id: "age_occ",
      ask: "How old are you, and are you studying or working?",
      chips: ["24, working", "21, student", "29, founder", "27, freelancer"],
      parse: (a) => {
        const age = num(a);
        return { age: age && age > 15 && age < 90 ? Math.round(age) : null, occupation: pick(a, [[/stud|college|uni/i, "student"], [/found|startup/i, "founder"], [/freelanc/i, "freelancer"], [/work|job|engineer|analyst|designer|manager|developer|pm/i, "working"]]) };
      },
      done: (s) => !!s.traits.age && !!s.traits.occupation,
    },
    {
      id: "company",
      ask: "Where do you work or study? I'll use it to estimate your commute.",
      chips: ["Flipkart", "Infosys", "Christ University", "A startup in Koramangala"],
      parse: (a) => ({ company_or_college: a.slice(0, 80), commute_locality: findLocs(a)[0] ?? null }),
      done: (s) => !!s.traits.company_or_college,
    },
    {
      id: "work_mode",
      ask: "Are you in the office every day, hybrid, or fully remote?",
      chips: ["Office every day", "Hybrid", "Fully remote"],
      parse: (a) => ({ work_mode: pick(a, [[/remote|home|wfh/i, "remote"], [/hybrid|mix|some/i, "hybrid"], [/office|every|daily/i, "office"]]), wfh_needs_quiet: /remote|hybrid|wfh|home/i.test(a) ? true : null }),
      done: (s) => !!s.traits.work_mode,
    },
    {
      id: "diet",
      ask: "Food matters in a shared kitchen 🙂 What's your diet?",
      chips: ["Vegetarian", "Eggetarian", "Non-veg", "Jain", "Vegan"],
      parse: (a) => ({ diet: pick(a, [[/jain/i, "jain"], [/vegan/i, "vegan"], [/egg/i, "eggetarian"], [/non|meat|chicken|fish/i, "nonveg"], [/veg/i, "veg"]]) }),
      done: (s) => !!s.traits.diet,
    },
    {
      id: "cooking",
      ask: "How often do you cook? And would you need a veg-only kitchen?",
      chips: ["Cook daily, veg kitchen please", "Sometimes, any kitchen", "Never — Swiggy life"],
      parse: (a) => ({ cooking: pick(a, [[/never|swiggy|zomato|order/i, "never"], [/daily|every|lot/i, "daily"], [/some|weekend|occasion/i, "sometimes"]]), veg_kitchen: /veg[- ]?(only )?kitchen|veg kitchen please/i.test(a) ? true : /any kitchen|don.?t mind/i.test(a) ? false : null }),
      done: (s) => !!s.traits.cooking,
    },
    {
      id: "sleep",
      ask: "Early bird or night owl?",
      chips: ["Early bird", "Flexible", "Night owl"],
      parse: (a) => ({ sleep: pick(a, [[/early|morning|bird/i, "early"], [/night|owl|late/i, "late"], [/flex|both|depends/i, "flexible"]]) }),
      done: (s) => !!s.traits.sleep,
    },
    {
      id: "clean",
      ask: "On a scale of 1–5, how tidy are you? (5 = spotless)",
      chips: ["5", "4", "3", "2"],
      parse: (a) => {
        const n = num(a);
        return { cleanliness: n && n >= 1 && n <= 5 ? Math.round(n) : /spotless|very|super/i.test(a) ? 5 : /messy/i.test(a) ? 2 : null };
      },
      done: (s) => !!s.traits.cleanliness,
    },
    {
      id: "habits",
      ask: "Do you smoke or drink?",
      chips: ["Neither", "Drink socially", "Smoke outside only", "Both"],
      parse: (a) => ({
        smoking: /neither|don.?t smoke|no smok/i.test(a) ? "no" : /outside/i.test(a) ? "outside" : /smoke|both/i.test(a) ? "yes" : /neither|no\b/i.test(a) ? "no" : null,
        drinking: /neither|don.?t drink|no drink/i.test(a) ? "no" : /social|occasion/i.test(a) ? "social" : /regular|both/i.test(a) ? "regular" : /smoke outside only/i.test(a) ? "no" : null,
      }),
      done: (s) => !!s.traits.smoking && !!s.traits.drinking,
    },
    {
      id: "guests",
      ask: "How often do you have friends over?",
      chips: ["Rarely", "Sometimes", "Often"],
      parse: (a) => ({ guests: pick(a, [[/rare|never|hardly/i, "rarely"], [/often|lot|every weekend/i, "often"], [/some|occasion/i, "sometimes"]]) }),
      done: (s) => !!s.traits.guests,
    },
    {
      id: "social",
      ask: "Introvert or extrovert? 1 = quiet evenings, 5 = house parties.",
      chips: ["1", "2", "3", "4", "5"],
      parse: (a) => {
        const n = num(a);
        return { social: n && n >= 1 && n <= 5 ? Math.round(n) : /intro/i.test(a) ? 2 : /extro/i.test(a) ? 4 : null, noise: n && n >= 1 && n <= 5 ? Math.round(n) : null };
      },
      done: (s) => !!s.traits.social,
    },
    {
      id: "pets",
      ask: "How do you feel about pets?",
      chips: ["I have a pet", "Love pets", "Okay with pets", "No pets please"],
      parse: (a) => {
        const p = pick(a, [[/have|my (dog|cat)/i, "have"], [/no pet|allerg|not ok/i, "no"], [/love/i, "love"], [/ok|fine|okay/i, "ok"]]);
        return { pets: p, no_pets: p === "no" ? true : p ? false : null };
      },
      done: (s) => !!s.traits.pets,
    },
    {
      id: "languages",
      ask: "Which languages do you speak at home?",
      chips: ["English, Hindi", "English, Kannada", "English, Tamil", "English, Telugu"],
      parse: (a) => {
        const l = LANGUAGES.filter((x) => new RegExp(x, "i").test(a));
        return { languages: l.length ? l : null };
      },
      done: (s) => !!s.traits.languages?.length,
    },
    {
      id: "hobbies",
      ask: "What do you do for fun? Pick a few or type your own.",
      chips: ["Running, trekking", "Board games, coffee", "Music, reading", "Gaming, cricket"],
      parse: (a) => {
        const h = HOBBIES.filter((x) => new RegExp(x.split(" ")[0]!, "i").test(a));
        return { hobbies: h.length ? h : a.split(/,|and/).map((x) => x.trim()).filter(Boolean).slice(0, 5) };
      },
      done: (s) => !!s.traits.hobbies?.length,
    },
    {
      id: "budget",
      ask: "What's your monthly budget for your share of rent?",
      chips: ["₹10k–15k", "₹15k–25k", "₹25k–40k", "₹40k+"],
      parse: (a) => {
        const nums = (a.replace(/,/g, "").match(/\d+(\.\d+)?\s*k?/gi) ?? []).map((x) => num(x) ?? 0).filter(Boolean);
        if (!nums.length) return null;
        const lo = Math.min(...nums);
        const hi = nums.length > 1 ? Math.max(...nums) : /\+/.test(a) ? lo * 1.6 : lo;
        return { budget_min: Math.round(lo), budget_max: Math.round(hi) };
      },
      done: (s) => s.budget_max > 0 && s.budget_max !== 25000,
    },
    {
      id: "localities",
      ask: "Which areas are you considering? Name a few Bangalore localities.",
      chips: ["Koramangala, HSR Layout", "Indiranagar, Domlur", "Whitefield, Marathahalli", "Jayanagar, JP Nagar"],
      parse: (a) => {
        const l = findLocs(a);
        return l.length ? { preferred_localities: l } : null;
      },
      done: (s) => s.preferred_localities.length > 0,
    },
    {
      id: "movein",
      ask: "When do you want to move in?",
      chips: ["Within 2 weeks", "Next month", "In 2 months"],
      parse: (a) => {
        const days = /week/i.test(a) ? 14 : /2 month|two month/i.test(a) ? 60 : /month/i.test(a) ? 30 : /asap|now|immediate/i.test(a) ? 7 : null;
        if (!days) return null;
        return { move_in_date: new Date(Date.now() + days * 86400000).toISOString().slice(0, 10) };
      },
      done: (s) => !!s.move_in_date,
    },
    {
      id: "flatmate_pref",
      ask: "Any preference for who you live with? And should smokers be a dealbreaker?",
      chips: ["Anyone, no smokers", "Women only", "Men only", "Anyone is fine"],
      parse: (a) => ({
        flatmate_gender: /women|female|girls/i.test(a) ? "women" : /\bmen\b|male|guys/i.test(a) ? "men" : /any/i.test(a) ? "any" : null,
        women_only: /women only/i.test(a) ? true : null,
        no_smokers: /no smok/i.test(a) ? true : /is fine|don.?t mind/i.test(a) ? false : null,
      }),
      done: () => false, // always worth asking once (tracked via the asked list)
    },
    {
      id: "bio",
      ask: "Last one — write a line or two about yourself for potential flatmates.",
      chips: ["Calm, tidy, love cooking on weekends", "Night-owl coder, super chill", "Early runner, quiet evenings"],
      parse: (a) => ({ bio: a.slice(0, 400) }),
      done: (s) => s.bio.trim().length > 10,
    },
  ];
}

export { yes as isYes, no as isNo };
