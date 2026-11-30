import { LOCALITIES } from "@/data/localities";
import { metricsFor } from "@/lib/metrics/definitions";
import { buildPlanAndTour, templateFor } from "@/lib/floorplans";
import type {
  Category,
  Conversation,
  Favorite,
  FloorPlan,
  Intent,
  KycVerification,
  LifestyleProfile,
  Locality,
  Match,
  Message,
  Poi,
  PoiCategory,
  Profile,
  ProjectUpdate,
  Property,
  PropertyMedia,
  PropertyMetric,
  Review,
  Swipe,
  Tables,
  TourScene,
  Traits,
  Visit,
  VisitSlot,
} from "@/lib/types";
import { slugify } from "@/lib/utils";
import { PHOTOS, PHOTO_POOL, PORTRAIT, unsplash } from "./media";

const BASE_PHOTOS = PHOTOS;
import { Rng } from "./random";

export const DEMO = {
  seeker: { email: "seeker@basera.demo", name: "Aarav Mehta" },
  seller: { email: "owner@basera.demo", name: "Meera Rao" },
  admin: { email: "ops@basera.demo", name: "Every Space Verification Desk" },
  password: "basera-demo-2026",
};

export type SeedData = { [K in keyof Tables]: Tables[K][] };

export const SOCIETY = [
  "Banyan Courtyard", "Neelgiri Heights", "Tamarind Residency", "Cubbon Crest", "Laterite Lofts", "Gulmohar Greens",
  "Kaveri Terraces", "Jacaranda Park", "Sampige Enclave", "Mallige Residency", "Honge Gardens", "Nandi View",
  "Lakeside Arcadia", "Silver Oak Towers", "Mayflower Court", "Rain Tree Homes", "Akasha Skyhomes", "Parijata Villas",
  "Hebbal Lakefront", "Copperpod Commons", "Chirping Woods", "Tulsi Habitat", "Vana Residences", "Kadamba Grove",
];
export const OFFICE_NAMES = [
  "Laterite Works", "Cubbon Commons", "Indigo Hub", "The Filter Coffee Floor", "Namma Desk", "Orbit Tech Suites",
  "Bluebell Business Bay", "Silk Route Studios", "Terrace Office Co.", "Granite Square", "Pinnacle Point", "Lakeview Cowork",
];
export const FIRST_W = ["Ananya", "Diya", "Isha", "Kavya", "Meera", "Nikita", "Priya", "Riya", "Sanya", "Tanvi", "Aditi", "Shreya", "Pooja", "Neha", "Sneha", "Divya", "Aisha", "Fatima", "Zoya", "Sara", "Lakshmi", "Deepa", "Harini", "Keerthi", "Bhavana", "Ritika", "Simran", "Mehak", "Nandini", "Swati"];
export const FIRST_M = ["Aarav", "Arjun", "Rohan", "Karthik", "Vikram", "Siddharth", "Aditya", "Rahul", "Nikhil", "Varun", "Ishaan", "Kabir", "Yash", "Pranav", "Manish", "Imran", "Faiz", "Joel", "Kevin", "Abhishek", "Harsha", "Naveen", "Suhas", "Tejas", "Ravi", "Gaurav", "Akash", "Dev", "Omkar", "Sahil"];
export const LAST = ["Sharma", "Iyer", "Reddy", "Nair", "Rao", "Gowda", "Shetty", "Menon", "Kulkarni", "Patel", "Khan", "Das", "Mukherjee", "Fernandes", "Singh", "Verma", "Joshi", "Hegde", "Pillai", "Bhat", "Kamath", "Chatterjee", "Ali", "D'Souza", "Naidu"];
const COMPANIES = ["Flipkart", "Swiggy", "Razorpay", "Infosys", "Wipro", "Zerodha", "Atlassian", "Google", "Microsoft", "Myntra", "CRED", "Meesho", "Goldman Sachs", "Intuit", "SAP Labs", "Accenture", "a startup"];
const COLLEGES = ["IISc", "Christ University", "IIM Bangalore", "NIFT Bengaluru", "Jain University", "RV College", "PES University"];
const HOBBIES = ["Running", "Cooking", "Board games", "Trekking", "Reading", "Gaming", "Yoga", "Music", "Photography", "Cycling", "Badminton", "Painting", "Stand-up comedy", "Cricket", "Football", "Dancing", "Theatre", "Coffee", "Podcasts", "Gardening"];
const LANGS = ["English", "Hindi", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi", "Bengali", "Gujarati", "Punjabi", "Urdu", "Odia"];
const FESTIVALS = ["Diwali", "Eid", "Christmas", "Onam", "Pongal", "Ugadi", "Durga Puja", "Holi", "Ganesh Chaturthi", "Baisakhi"];

const POI_NAMES: Record<PoiCategory, string[]> = {
  grocery: ["Namdhari's Fresh", "More Supermarket", "Nilgiris", "Ratnadeep", "Spar Hypermarket", "Local kirana store", "Star Bazaar"],
  school: ["National Public School", "DPS", "Kendriya Vidyalaya", "Bishop Cotton", "Vibgyor High", "Greenwood High", "Ryan International"],
  hospital: ["Manipal Hospital", "Apollo Clinic", "Narayana Health", "Fortis", "Cloudnine", "Motherhood Hospital", "Sakra"],
  metro: ["Metro station"],
  gym: ["Cult.fit", "Gold's Gym", "Anytime Fitness", "Snap Fitness", "Community gym"],
  cafe: ["Third Wave Coffee", "Blue Tokai", "Starbucks", "Dyu Art Café", "Brahmin's Coffee Bar", "Chai Point", "Matteo"],
  park: ["Neighbourhood park", "Lake walkway", "BBMP park", "Children's park"],
  atm: ["SBI ATM", "HDFC ATM", "ICICI ATM", "Axis ATM"],
  pharmacy: ["Apollo Pharmacy", "MedPlus", "Wellness Forever", "1mg store"],
  restaurant: ["Meghana Foods", "Vidyarthi Bhavan", "MTR", "Truffles", "Empire", "Nagarjuna", "CTR", "Toit"],
};

export function generateSeed(ids: { seeker?: string; seller?: string; admin?: string } = {}): SeedData {
  const rng = new Rng(20261130);
  const now = Date.now();
  const iso = (offsetDays: number) => new Date(now + offsetDays * 86400000).toISOString();
  const dateOnly = (offsetDays: number) => iso(offsetDays).slice(0, 10);

  const data: SeedData = {
    profiles: [], lifestyle_profiles: [], family_members: [], localities: LOCALITIES, pois: [], properties: [],
    property_metrics: [], property_media: [], tour_scenes: [], floor_plans: [], project_updates: [], visit_slots: [],
    visits: [], favorites: [], saved_searches: [], reviews: [], swipes: [], matches: [], conversations: [], messages: [],
    contact_shares: [], kyc_verifications: [], credentials: [], leads: [],
  };

  /* ───────── accounts ───────── */
  const mkProfile = (p: Partial<Profile> & { id: string; full_name: string }): Profile => ({
    email: null, avatar_url: null, phone: null, roles: ["seeker"], kyc_status: "none", response_rate: 0, is_demo: true,
    created_at: iso(-rng.int(20, 400)), ...p,
  });
  const seekerId = ids.seeker ?? rng.uuid();
  const sellerId = ids.seller ?? rng.uuid();
  const adminId = ids.admin ?? rng.uuid();
  data.profiles.push(
    mkProfile({ id: seekerId, full_name: DEMO.seeker.name, email: DEMO.seeker.email, avatar_url: PORTRAIT("man", 32), roles: ["seeker"], is_demo: false }),
    mkProfile({ id: sellerId, full_name: DEMO.seller.name, email: DEMO.seller.email, avatar_url: PORTRAIT("woman", 65), roles: ["seeker", "seller"], kyc_status: "verified", response_rate: 96, is_demo: false }),
    mkProfile({ id: adminId, full_name: DEMO.admin.name, email: DEMO.admin.email, roles: ["admin", "seeker"], is_demo: false }),
  );
  data.kyc_verifications.push({
    id: rng.uuid(), user_id: sellerId, method: "digilocker_sandbox", full_name: DEMO.seller.name, aadhaar_last4: "4821",
    pan_masked: "ABCPR••••K", ref_id: "DL-SBX-7Q2M9", doc_type: "e-Khata", doc_url: null, doc_name_match: true,
    status: "verified", verified_at: iso(-60), created_at: iso(-61),
  });

  // other verified owners
  const owners: string[] = [sellerId];
  for (let i = 0; i < 22; i++) {
    const woman = rng.bool();
    const id = rng.uuid();
    const name = `${rng.pick(woman ? FIRST_W : FIRST_M)} ${rng.pick(LAST)}`;
    data.profiles.push(mkProfile({ id, full_name: name, avatar_url: PORTRAIT(woman ? "woman" : "man", rng.int(1, 99)), roles: ["seller"], kyc_status: i < 19 ? "verified" : "pending", response_rate: rng.int(72, 100) }));
    if (i >= 19) {
      data.kyc_verifications.push({
        id: rng.uuid(), user_id: id, method: "digilocker_sandbox", full_name: name, aadhaar_last4: String(rng.int(1000, 9999)),
        pan_masked: null, ref_id: `DL-SBX-${rng.int(10000, 99999)}`, doc_type: rng.pick(["Sale deed", "e-Khata", "BESCOM bill"]),
        doc_url: null, doc_name_match: rng.bool(0.7), status: "pending", verified_at: null, created_at: iso(-rng.int(0, 3)),
      });
    }
    owners.push(id);
  }

  /* ───────── POIs ───────── */
  const poiCats = Object.keys(POI_NAMES) as PoiCategory[];
  for (const loc of LOCALITIES) {
    for (const cat of poiCats) {
      const count = cat === "metro" ? (loc.metro_station ? 1 : 0) : rng.int(2, 4);
      for (let i = 0; i < count; i++) {
        const isMetro = cat === "metro";
        const dist = isMetro ? Math.min(loc.metro_km, 1.6) : rng.float(0.15, 1.4);
        const ang = rng.float(0, Math.PI * 2);
        data.pois.push({
          id: rng.uuid(), locality_id: loc.id, category: cat,
          name: isMetro ? `${loc.metro_station} Metro (${loc.metro_line})` : rng.pick(POI_NAMES[cat]),
          lat: loc.lat + (Math.sin(ang) * dist) / 111, lng: loc.lng + (Math.cos(ang) * dist) / 109,
        });
      }
    }
  }

  /* ───────── properties ───────── */
  type Spec = { intent: Intent; category: Category; n: number };
  const specs: Spec[] = [
    { intent: "rent", category: "apartment", n: 46 },
    { intent: "rent", category: "independent_house", n: 6 },
    { intent: "rent", category: "villa", n: 4 },
    { intent: "sale", category: "apartment", n: 22 },
    { intent: "sale", category: "villa", n: 8 },
    { intent: "sale", category: "independent_house", n: 6 },
    { intent: "rent", category: "pg", n: 7 },
    { intent: "rent", category: "coliving", n: 9 },
    { intent: "lease", category: "office", n: 10 },
    { intent: "rent", category: "coworking", n: 10 },
    { intent: "lease", category: "retail", n: 4 },
    { intent: "sale", category: "office", n: 3 },
  ];

  let idx = 0;
  for (const spec of specs) {
    for (let k = 0; k < spec.n; k++) {
      idx++;
      const loc = spec.category === "office" || spec.category === "coworking"
        ? rng.pick(LOCALITIES.filter((l) => ["Central", "ORR", "East", "North"].includes(l.zone)))
        : rng.pick(LOCALITIES);
      const prop = makeProperty(rng, spec.intent, spec.category, loc, idx, owners, iso, dateOnly);
      // Meera (demo seller) owns a handful with interesting statuses
      if (idx % 19 === 3) prop.owner_id = sellerId;
      data.properties.push(prop);
    }
  }
  // demo seller statuses
  const meera = data.properties.filter((p) => p.owner_id === sellerId);
  if (meera[1]) meera[1].status = "rented";
  if (meera[2]) { meera[2].status = "pending_review"; meera[2].verified_at = null; }
  if (meera[3]) { meera[3].status = "draft"; meera[3].verified_at = null; meera[3].wizard_step = 4; }
  // a few others pending review for the admin queue
  data.properties.filter((p) => p.owner_id !== sellerId).slice(-4).forEach((p) => { p.status = "pending_review"; p.verified_at = null; });

  for (const p of data.properties) {
    const loc = LOCALITIES.find((l) => l.id === p.locality_id)!;
    data.property_metrics.push(...makeMetrics(rng, p, loc, iso));
    data.property_media.push(...makeMedia(rng, p, iso));
    const amenities = p.category === "coworking" || p.category === "office" ? ["cafe"] : rng.bool(0.6) ? rng.sample(["gym", "pool", "lobby", "yoga"], rng.int(1, 3)) : [];
    const { plan, scenes } = buildPlanAndTour({
      propertyId: p.id, template: templateFor(p.category, p.bhk), areaSqft: p.area_sqft,
      pick: (a) => rng.pick(a), uuid: () => rng.uuid(), amenities, capturedAt: iso(-rng.int(2, 25)),
    });
    data.floor_plans.push(plan as FloorPlan);
    data.tour_scenes.push(...(scenes as TourScene[]));
    data.visit_slots.push(...makeSlots(rng, p.id));
    const nReviews = p.status === "live" ? rng.int(1, 4) : 0;
    for (let r = 0; r < nReviews; r++) data.reviews.push(makeReview(rng, p, iso));
    if (p.is_new_project) data.project_updates.push(...makeUpdates(rng, p, iso));
  }

  /* ───────── flatmates ───────── */
  const flatmateIds: string[] = [];
  // 200 flatmates with a unique portrait each (randomuser.me has 100 per gender; 32/65 belong to the demo accounts).
  const portraitIdx = (gender: "woman" | "man") => (n: number) => {
    const skip = gender === "man" ? 32 : 65;
    return (n >= skip ? n + 1 : n) % 100;
  };
  for (let i = 0; i < 200; i++) {
    const gender = i % 2 === 0 ? "woman" : "man";
    const id = rng.uuid();
    const first = rng.pick(gender === "woman" ? FIRST_W : FIRST_M);
    const last = rng.pick(LAST);
    const name = `${first} ${last}`;
    const portrait = PORTRAIT(gender, portraitIdx(gender)(Math.floor(i / 2)));
    const phone = `+91 ${rng.pick(["98", "97", "96", "99", "90", "88", "81", "77"])}${rng.int(100, 999)} ${rng.int(10000, 99999)}`;
    const email = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + "@basera.demo";
    data.profiles.push(mkProfile({ id, full_name: name, email, phone, avatar_url: portrait, roles: ["seeker"], kyc_status: rng.bool(0.75) ? "verified" : "none" }));
    data.lifestyle_profiles.push(makeLifestyle(rng, id, gender, portrait, iso));
    flatmateIds.push(id);
  }
  // demo seeker's own profile (complete) — vegetarian-friendly early riser who works hybrid at Koramangala
  data.lifestyle_profiles.push({
    user_id: seekerId,
    traits: {
      gender: "man", age: 26, occupation: "working", company_or_college: "Razorpay", work_mode: "hybrid", diet: "eggetarian",
      cooking: "sometimes", smoking: "no", drinking: "social", sleep: "early", cleanliness: 4, guests: "sometimes", noise: 3,
      social: 3, pets: "love", languages: ["English", "Hindi", "Kannada"], hobbies: ["Running", "Board games", "Coffee", "Trekking"],
      festivals: ["Diwali", "Holi"], prayer_space: false, fitness: "daily", wfh_needs_quiet: true, room_type: "private", furnishing: "semi",
      commute_to: { label: "Office · Koramangala", lat: 12.9352, lng: 77.6245 },
    },
    dealbreakers: { flatmate_gender: "any", no_smokers: true, no_pets: false, veg_kitchen: false },
    weights: {},
    budget_min: 15000, budget_max: 30000,
    preferred_localities: ["koramangala", "hsr-layout", "indiranagar", "btm-layout"],
    move_in_date: dateOnly(21), looking_for_flatmate: true, women_only: false,
    bio: "Product analyst. Morning runner, weekend trekker, makes a mean filter coffee. Looking for a calm, tidy home near Koramangala.",
    photos: [PORTRAIT("man", 32)], completeness: 92, updated_at: iso(-2),
  });
  // a chunk of flatmates have already liked the demo seeker → instant matches during the demo
  for (const fid of rng.sample(flatmateIds, 45)) {
    data.swipes.push({ swiper_id: fid, target_id: seekerId, direction: rng.bool(0.15) ? "superlike" : "like", created_at: iso(-rng.int(0, 10)) });
  }
  // one existing match + chat
  const matched = flatmateIds[7]!;
  data.swipes.push({ swiper_id: seekerId, target_id: matched, direction: "like", created_at: iso(-3) });
  if (!data.swipes.find((s) => s.swiper_id === matched && s.target_id === seekerId))
    data.swipes.push({ swiper_id: matched, target_id: seekerId, direction: "like", created_at: iso(-3) });
  const m: Match = { id: rng.uuid(), user_a: seekerId, user_b: matched, score: 93, created_at: iso(-3) };
  data.matches.push(m);
  const conv: Conversation = { id: rng.uuid(), kind: "flatmate", property_id: null, participants: [seekerId, matched], last_message_at: iso(-1), created_at: iso(-3) };
  data.conversations.push(conv);
  const mateName = data.profiles.find((p) => p.id === matched)!.full_name.split(" ")[0];
  const msgs: [string, string, number][] = [
    [matched, `Hey Aarav! 93% match 😄 I'm also looking around Koramangala / HSR.`, -3],
    [seekerId, `Hi ${mateName}! Yes — budget ~₹25k each for a 2BHK. Early riser here, hope that's ok?`, -2.9],
    [matched, "Perfect, I'm up by 6:30 for the gym anyway. Want to shortlist a few on Every Space and visit together this weekend?", -1.2],
  ];
  for (const [sender, body, d] of msgs) data.messages.push({ id: rng.uuid(), conversation_id: conv.id, sender_id: sender, body, created_at: iso(d) });

  /* ───────── seeker activity ───────── */
  const live = data.properties.filter((p) => p.status === "live");
  const liveRent = live.filter((p) => p.intent === "rent" && p.category === "apartment");
  for (const p of rng.sample(liveRent, 4)) data.favorites.push({ user_id: seekerId, property_id: p.id, created_at: iso(-rng.int(0, 6)) } as Favorite);
  const meeraLive = live.filter((p) => p.owner_id === sellerId);
  const visitTargets = [...meeraLive.slice(0, 1), ...rng.sample(liveRent, 2)];
  visitTargets.forEach((p, i) => {
    const day = new Date(now + (i + 2) * 86400000);
    day.setHours(11 + i * 2, 0, 0, 0);
    data.visits.push({
      id: rng.uuid(), property_id: p.id, seeker_id: seekerId, starts_at: day.toISOString(), mode: i === 2 ? "video" : "in_person",
      status: i === 0 ? "requested" : i === 1 ? "confirmed" : "completed", party_size: 2, notes: i === 0 ? "Coming with my flatmate. Want to check water pressure on the top floor." : "",
      proposed_at: null, assigned_agent: i === 1 ? "Rakesh (Every Space field team)" : null, created_at: iso(-1), updated_at: iso(-1),
    } as Visit);
  });
  // a few more requests on Meera's listings from flatmate profiles
  for (const p of meeraLive.slice(0, 3)) {
    const fid = rng.pick(flatmateIds);
    const day = new Date(now + rng.int(1, 6) * 86400000);
    day.setHours(rng.pick([10, 12, 16, 18]), rng.pick([0, 30]), 0, 0);
    data.visits.push({ id: rng.uuid(), property_id: p.id, seeker_id: fid, starts_at: day.toISOString(), mode: "in_person", status: "requested", party_size: 1, notes: "", proposed_at: null, assigned_agent: null, created_at: iso(-0.3), updated_at: iso(-0.3) } as Visit);
  }
  // property conversation seeker ↔ seller
  if (meeraLive[0]) {
    const pc: Conversation = { id: rng.uuid(), kind: "property", property_id: meeraLive[0].id, participants: [seekerId, sellerId], last_message_at: iso(-0.5), created_at: iso(-1) };
    data.conversations.push(pc);
    data.messages.push(
      { id: rng.uuid(), conversation_id: pc.id, sender_id: seekerId, body: "Hi Meera, is the flat still available from next month? Are two working professionals ok?", created_at: iso(-1) },
      { id: rng.uuid(), conversation_id: pc.id, sender_id: sellerId, body: "Hi Aarav! Yes, available from the 1st. Working professionals are welcome — I've opened Saturday slots for visits.", created_at: iso(-0.5) },
    );
  }

  return data;
}

/* ───────────────────────── helpers ───────────────────────── */

export function makeProperty(
  rng: Rng, intent: Intent, category: Category, loc: Locality, idx: number, owners: string[],
  iso: (d: number) => string, dateOnly: (d: number) => string,
): Property {
  const id = rng.uuid();
  const commercial = ["office", "coworking", "retail"].includes(category);
  const shared = category === "pg" || category === "coliving";
  let bhk = commercial ? 0 : shared ? rng.int(1, 3) : category === "villa" ? rng.int(3, 5) : category === "independent_house" ? rng.int(2, 4) : rng.pick([1, 2, 2, 2, 3, 3, 4]);
  if (intent === "sale" && category === "apartment") bhk = Math.max(2, bhk);
  const area = commercial
    ? category === "coworking" ? rng.round(rng.int(3000, 15000), 100) : category === "retail" ? rng.round(rng.int(400, 2500), 50) : rng.round(rng.int(1500, 12000), 100)
    : shared ? rng.round(rng.int(180, 320), 10) : rng.round(bhk * rng.int(480, 640) + (category === "villa" ? 1200 : 0), 10);
  const factor = rng.float(0.82, 1.22);
  let price: number;
  if (category === "coworking") price = rng.round(rng.int(6500, 16000) * (loc.avg_price_sqft / 12000), 250);
  else if (commercial && intent === "sale") price = rng.round(area * loc.avg_price_sqft * 1.25 * factor, 100000);
  else if (commercial) price = rng.round(area * rng.int(65, 140) * (loc.avg_price_sqft / 12000), 1000);
  else if (shared) price = rng.round(rng.int(9000, 22000) * (loc.avg_rent_2bhk / 34000) * (category === "coliving" ? 1.2 : 1), 500);
  else if (intent === "sale") price = rng.round(area * loc.avg_price_sqft * factor * (category === "villa" ? 1.3 : 1), 100000);
  else price = rng.round(loc.avg_rent_2bhk * (0.55 + bhk * 0.24) * factor * (category === "villa" ? 1.6 : 1), 500);

  const name = commercial ? rng.pick(OFFICE_NAMES) : rng.pick(SOCIETY);
  const catWord: Record<Category, string> = {
    apartment: `${bhk} BHK apartment`, villa: `${bhk} BHK villa`, independent_house: `${bhk} BHK independent house`,
    pg: "PG private room", coliving: "Co-living suite", office: "Managed office floor", coworking: "Coworking desks", retail: "High-street retail space",
  };
  const title = `${catWord[category]} · ${name}`;
  const ang = rng.float(0, Math.PI * 2);
  const d = rng.float(0.1, 1.6);
  const total_floors = commercial ? rng.int(4, 18) : category === "villa" || category === "independent_house" ? rng.int(2, 3) : rng.int(4, 26);
  const isNew = intent === "sale" && rng.bool(0.3) && category !== "independent_house";
  const furnishing = commercial || shared ? "furnished" : rng.pick(["furnished", "semi", "semi", "unfurnished"] as const);
  const highlights = commercial
    ? rng.sample(["Plug-and-play", "24×7 access", "Metro walkable", "Dedicated parking", "Redundant fibre", "Phone booths", "Rooftop café"], 3)
    : rng.sample(["Cauvery water", "Full power backup", "Lake view", "East facing", "Pet friendly", "Gated society", "Metro walkable", "Bachelors welcome", "Newly painted", "Modular kitchen", "Quiet street", "Kids' play area"], 3);
  const status = rng.bool(0.04) ? "rented" : "live";
  return {
    id, owner_id: owners[(idx * 7) % owners.length]!, slug: `${slugify(title)}-${loc.slug}-${idx}`, title, intent, category,
    locality_id: loc.id, address: `${ordinal(rng.int(1, 40))} Cross, ${loc.name}, Bengaluru`,
    lat: loc.lat + (Math.sin(ang) * d) / 111, lng: loc.lng + (Math.cos(ang) * d) / 109,
    price, deposit_months: commercial ? rng.int(3, 6) : shared ? rng.int(1, 2) : intent === "sale" ? 0 : rng.pick([2, 3, 3, 5, 6, 10]),
    maintenance: intent === "sale" ? 0 : rng.round(area * rng.float(2, 4.5), 100), area_sqft: area, bhk,
    bathrooms: commercial ? rng.int(2, 6) : Math.max(1, bhk + rng.int(-1, 1)), balconies: commercial ? 0 : rng.int(0, 3),
    floor: rng.int(0, Math.max(0, total_floors - 1)), total_floors, furnishing, facing: rng.pick(["East", "North", "North-East", "West", "South"]),
    age_years: isNew ? 0 : rng.int(1, 18), available_from: dateOnly(rng.int(-5, 45)),
    tenant_pref: commercial ? "company" : intent === "sale" ? "any" : rng.pick(["any", "any", "family", "bachelors", "women"] as const),
    seats: category === "coworking" ? rng.int(40, 400) : category === "office" ? Math.round(area / 70) : null,
    rera_id: intent === "sale" ? `PRM/KA/RERA/1251/${rng.int(300, 499)}/PR/${rng.int(170000, 260000)}/00${rng.int(1000, 9999)}` : null,
    khata: intent === "sale" ? rng.pick(["A", "A", "e-khata", "B"] as const) : null,
    status, reject_reason: null, verified_at: iso(-rng.int(3, 90)), last_confirmed_at: iso(-rng.int(0, 9)),
    cover_url: "", description: describe(rng, category, intent, loc, bhk, furnishing),
    highlights, view_count: rng.int(40, 2400), is_new_project: isNew, wizard_step: 7, created_at: iso(-rng.int(5, 120)), updated_at: iso(-rng.int(0, 5)),
  };
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]!);
}

export function describe(rng: Rng, category: Category, intent: Intent, loc: Locality, bhk: number, furnishing: string) {
  if (category === "coworking") return `Bright, design-led coworking in ${loc.name} with hot desks, dedicated desks and private cabins. Ergonomic chairs, redundant fibre, unlimited filter coffee and community events every week.`;
  if (category === "office") return `A ${intent === "sale" ? "pre-leased" : "plug-and-play"} office floor in ${loc.name} with a reception, boardroom, cabins and an open-plan desk zone. Full DG backup, 24×7 access and covered parking.`;
  if (category === "retail") return `Ground-floor high-street frontage in ${loc.name} with great walk-in visibility, a 3-phase connection and parking in front.`;
  if (category === "pg" || category === "coliving") return `Fully managed ${category === "pg" ? "PG" : "co-living"} in ${loc.name}: private room, housekeeping, Wi-Fi, meals ${rng.bool() ? "included" : "optional"} and a community of young professionals.`;
  const vibe = rng.pick(["sun-filled", "airy", "quiet", "freshly painted", "well-kept", "spacious"]);
  return `A ${vibe} ${bhk} BHK ${category === "villa" ? "villa" : category === "independent_house" ? "independent house" : "apartment"} in ${loc.name}, ${furnishing === "furnished" ? "fully furnished" : furnishing === "semi" ? "semi-furnished with wardrobes and a modular kitchen" : "unfurnished"}. ${loc.blurb} Every number below — water, power, rules and costs — has been checked by our verification team.`;
}

export function makeMetrics(rng: Rng, p: Property, loc: Locality, iso: (d: number) => string): PropertyMetric[] {
  const defs = metricsFor(p.category);
  const goodWater = loc.water_score >= 7;
  const commercial = ["office", "coworking", "retail"].includes(p.category);
  const v: Record<string, string | number | boolean | null> = {
    water_source: goodWater ? rng.pick(["Cauvery (BWSSB)", "Cauvery + Borewell"]) : rng.pick(["Borewell", "Borewell + Tanker", "Cauvery + Borewell", "Tanker"]),
    water_supply_hours: goodWater ? rng.pick([18, 20, 24, 24]) : rng.pick([4, 6, 8, 12, 24]),
    cauvery_stage_v: goodWater ? true : rng.bool(0.3),
    tanker_cost_month: goodWater ? 0 : rng.round(rng.int(800, 5500), 100),
    tanker_days_month: goodWater ? 0 : rng.int(2, 14),
    water_hardness: rng.pick(["Soft", "Moderate", "Hard"]),
    water_tds: goodWater ? rng.int(60, 180) : rng.int(250, 900),
    hot_water: rng.pick(["Geyser", "Solar", "Solar + Geyser"]),
    overhead_tank_litres: rng.round(rng.int(1000, 10000), 500),
    power_cuts_month: Math.max(0, Math.round((10 - loc.power_score) * rng.float(0.6, 1.8))),
    avg_cut_minutes: rng.round(rng.int(10, 120), 5),
    power_backup: rng.pick(["Full DG backup", "Full DG backup", "Lifts & common areas", "Inverter only", "None"]),
    dg_backup_pct: rng.pick([100, 100, 60, 30, 0]),
    sanctioned_load_kw: commercial ? rng.int(20, 120) : rng.int(3, 12),
    fiber_isps: rng.sample(["ACT Fibernet", "Airtel Xstream", "JioFiber", "Hathway", "Excitel", "BSNL"], rng.int(2, 4)).join(", "),
    max_broadband_mbps: rng.pick([150, 300, 500, 1000]),
    mobile_signal_jio: rng.int(2, 5), mobile_signal_airtel: rng.int(2, 5), mobile_signal_vi: rng.int(1, 4),
    construction_year: 2026 - p.age_years,
    builder: rng.pick(["Local builder", "Owner-built", "Laterite Developers", "Kaveri Constructions", "Banyan Homes", "Cubbon Realty"]),
    lifts: p.total_floors > 3 ? rng.int(1, 4) : 0,
    ceiling_height_ft: rng.pick([9.5, 10, 10.5, 11]),
    flooring: rng.pick(["Vitrified tiles", "Marble", "Granite", "Wooden"]),
    seepage: rng.bool(0.15),
    natural_light: rng.int(3, 5), ventilation: rng.int(2, 5),
    earthquake_zone: "Zone II",
    units_in_society: p.category === "independent_house" ? 1 : rng.int(12, 1200),
    parking_covered: rng.int(0, 2),
    women_safety_score: rng.int(3, 5),
    police_station_km: Number(rng.float(0.3, 3).toFixed(1)),
    street_lighting: rng.int(2, 5),
    visitors_allowed: rng.pick(["Anytime", "Till 10 pm", "Daytime only"]),
    gate_curfew: p.category === "pg" ? rng.pick(["11 pm", "10 pm"]) : rng.pick(["None", "None", "11 pm"]),
    notice_period_months: rng.pick([1, 1, 2]),
    lock_in_months: rng.pick([0, 6, 11]),
    house_help_cost: rng.round(rng.int(2500, 7000), 500),
    washrooms_attached: Math.max(0, p.bathrooms - 1),
    western_toilets: p.bathrooms,
    ac_rooms: p.furnishing === "furnished" ? rng.int(1, Math.max(1, p.bhk)) : 0,
    wardrobes: p.furnishing === "unfurnished" ? 0 : Math.max(1, p.bhk),
    balcony_view: rng.pick(["Lake", "Garden", "City", "Road", "Building"]),
    sports_courts: rng.sample(["Badminton", "Tennis", "Basketball", "Squash", "Cricket nets"], rng.int(0, 3)).join(", ") || "None",
    metro_walk_min: Math.round((loc.metro_km * 60) / 4.8),
    bus_stop_min: rng.int(2, 12),
    airport_min: Math.round(30 + Math.abs(loc.lat - 13.2) * 400 + rng.int(-5, 10)),
    orr_peak_min: rng.int(15, 70),
    railway_km: Number(rng.float(1, 9).toFixed(1)),
    cab_wait_min: rng.int(2, 12),
    road_width_ft: rng.pick([30, 40, 60, 80]),
    auto_availability: rng.int(2, 5),
    flood_risk: loc.flood_risk[0]!.toUpperCase() + loc.flood_risk.slice(1),
    waterlogging_history: loc.flood_risk === "high" ? rng.bool(0.7) : loc.flood_risk === "medium" ? rng.bool(0.3) : false,
    aqi_avg: loc.aqi + rng.int(-8, 8),
    noise_db: rng.int(42, 72),
    green_cover: rng.int(2, 5), mosquito_level: rng.int(1, 4),
    construction_nearby: rng.bool(0.3),
    khata: p.khata === "A" ? "A Khata" : p.khata === "B" ? "B Khata" : p.khata === "e-khata" ? "e-Khata" : null,
    rera_registered: p.intent === "sale" ? true : null,
    bank_approved: p.intent === "sale" ? rng.sample(["SBI", "HDFC", "ICICI", "Axis", "Kotak"], 3).join(", ") : null,
    maintenance_month: p.maintenance,
    electricity_avg_bill: rng.round(rng.int(900, 4500) * (commercial ? 8 : 1), 100),
    water_bill: goodWater ? rng.round(rng.int(200, 800), 50) : rng.round(rng.int(600, 2400), 50),
    deposit_months: p.deposit_months,
    brokerage: "Zero brokerage",
    property_tax_year: rng.round(p.area_sqft * rng.float(2, 5), 100),
    move_in_charges: rng.pick([0, 1000, 2500, 5000]),
    annual_hike_pct: rng.pick([5, 5, 7, 10]),
    seats_total: p.seats, cabins: rng.int(2, 20), meeting_rooms: rng.int(1, 8), conference_capacity: rng.pick([8, 12, 20, 40]), phone_booths: rng.int(2, 12),
  };
  const boolDefault = (key: string) => {
    switch (key) {
      case "bachelors_allowed": return p.tenant_pref !== "family";
      case "nonveg_allowed": return rng.bool(0.65);
      case "pets_allowed": return p.highlights.includes("Pet friendly") || rng.bool(0.35);
      case "couples_allowed": return rng.bool(0.4);
      case "smoking_allowed": return rng.bool(0.15);
      case "drinking_allowed": return rng.bool(0.5);
      case "water_24x7": return v.water_supply_hours === 24;
      case "owner_on_premises": return p.category === "independent_house" ? rng.bool(0.6) : false;
      case "house_help": return rng.bool(0.85);
      case "swimming_pool": return rng.bool(0.35);
      case "gated": return p.category !== "independent_house";
      default: return rng.bool(0.7);
    }
  };
  return defs.map((def) => {
    let value = def.key in v ? v[def.key]! : def.type === "bool" ? boolDefault(def.key) : null;
    if (value === null && def.type === "rating") value = rng.int(2, 5);
    const verified = p.status === "live" || p.status === "rented" ? rng.bool(0.86) : false;
    return { property_id: p.id, key: def.key, value: value ?? null, verified, verified_by: verified ? "Every Space field team" : null, verified_at: verified ? iso(-rng.int(1, 40)) : null };
  });
}

export function makeMedia(rng: Rng, p: Property, iso: (d: number) => string, PHOTOS: typeof PHOTO_POOL = BASE_PHOTOS): PropertyMedia[] {
  const commercial = ["office", "coworking", "retail"].includes(p.category);
  const list: [string, string][] = commercial
    ? [[rng.pick(PHOTOS.office), "Workspace"], ...rng.sample(PHOTOS.office, 4).map((x) => [x, rng.pick(["Open desks", "Meeting room", "Cabin", "Lounge"])] as [string, string]), [PHOTOS.office_exterior[0]!, "Building"]]
    : [
        [p.category === "villa" || p.category === "independent_house" ? rng.pick(PHOTOS.exterior_house) : rng.pick(PHOTOS.living), p.category === "villa" || p.category === "independent_house" ? "Exterior" : "Living room"],
        ...rng.sample(PHOTOS.living, 2).map((x) => [x, "Living room"] as [string, string]),
        [rng.pick(PHOTOS.kitchen), "Kitchen"],
        ...rng.sample(PHOTOS.bedroom, Math.min(2, Math.max(1, p.bhk))).map((x) => [x, "Bedroom"] as [string, string]),
        [rng.pick(PHOTOS.bathroom), "Bathroom"],
        [p.category === "apartment" ? rng.pick(PHOTOS.exterior_apartment) : rng.pick(PHOTOS.exterior_house), "Building"],
      ];
  const seen = new Set<string>();
  const out: PropertyMedia[] = [];
  list.forEach(([pid, room]) => {
    if (seen.has(pid)) return;
    seen.add(pid);
    out.push({
      id: rng.uuid(), property_id: p.id, kind: "photo", url: unsplash(pid), room, is_representative: room === "Building" && p.is_new_project,
      captured_at: iso(-rng.int(2, 30)), ai_tags: { room, confidence: Number(rng.float(0.82, 0.99).toFixed(2)) }, quality: { score: rng.int(78, 98), issues: [] }, sort: out.length, created_at: iso(-30),
    });
  });
  p.cover_url = out[0]!.url;
  return out;
}

export function makeSlots(rng: Rng, propertyId: string): VisitSlot[] {
  const slots: VisitSlot[] = [];
  const days = rng.sample([0, 1, 2, 3, 4, 5, 6], rng.int(3, 6));
  for (const weekday of days) {
    slots.push({ id: rng.uuid(), property_id: propertyId, weekday, start_time: rng.pick(["09:00", "10:00", "11:00"]), end_time: rng.pick(["13:00", "14:00"]) });
    if (rng.bool(0.7)) slots.push({ id: rng.uuid(), property_id: propertyId, weekday, start_time: rng.pick(["16:00", "17:00"]), end_time: rng.pick(["19:00", "20:00"]) });
  }
  return slots;
}

export function makeReview(rng: Rng, p: Property, iso: (d: number) => string): Review {
  const good = [
    "Exactly as the 360 tour showed — no surprises on visit day.",
    "Water and power numbers were spot on. Owner was responsive and fair on deposit.",
    "Loved the light in the mornings. Metro walk is genuinely 8 minutes.",
    "Clean society, helpful security. Tanker cost was as listed in summer.",
    "Booked a Saturday slot and the owner was there on time. Smooth move-in.",
  ];
  const mixed = [
    "Great flat, but traffic on the main road at 9 am is real — the commute metric was honest about it.",
    "Lovely place; power cuts are a little more frequent in May than listed.",
  ];
  const rating = rng.pick([5, 5, 4, 4, 4, 3]);
  return { id: rng.uuid(), property_id: p.id, author_name: `${rng.pick([...FIRST_W, ...FIRST_M])} ${rng.pick(LAST)[0]}.`, rating, body: rating >= 4 ? rng.pick(good) : rng.pick(mixed), created_at: iso(-rng.int(5, 200)) };
}

export function makeUpdates(rng: Rng, p: Property, iso: (d: number) => string): ProjectUpdate[] {
  const stages = ["Excavation complete", "Foundation & basement", "Structure up to 10th floor", "Façade & glazing", "MEP & interiors", "Landscaping & handover prep"];
  const done = rng.int(2, 5);
  return stages.slice(0, done).map((title, i) => ({
    id: rng.uuid(), property_id: p.id, date: iso(-30 * (done - i)), title, body: `${title} — inspected by our team on site.`, image_url: unsplash(rng.pick(PHOTOS.exterior_apartment), 900), progress: Math.round(((i + 1) / stages.length) * 100),
  }));
}

function makeLifestyle(rng: Rng, id: string, gender: "woman" | "man", portrait: string, iso: (d: number) => string): LifestyleProfile {
  const student = rng.bool(0.3);
  const traits: Traits = {
    gender, age: student ? rng.int(19, 24) : rng.int(22, 34), occupation: student ? "student" : rng.pick(["working", "working", "working", "freelancer", "founder"]),
    company_or_college: rng.pick(student ? COLLEGES : COMPANIES), work_mode: rng.pick(["office", "hybrid", "hybrid", "remote"]),
    diet: rng.pick(["veg", "nonveg", "nonveg", "eggetarian", "jain", "vegan", "veg"]), cooking: rng.pick(["daily", "sometimes", "never"]),
    smoking: rng.pick(["no", "no", "no", "outside", "yes"]), drinking: rng.pick(["no", "social", "social", "regular"]),
    sleep: rng.pick(["early", "flexible", "late"]), cleanliness: rng.int(2, 5), guests: rng.pick(["rarely", "sometimes", "often"]),
    noise: rng.int(1, 5), social: rng.int(1, 5), pets: rng.pick(["have", "love", "ok", "no"]),
    languages: ["English", ...rng.sample(LANGS.slice(1), rng.int(1, 2))], hobbies: rng.sample(HOBBIES, rng.int(3, 5)),
    festivals: rng.sample(FESTIVALS, rng.int(1, 3)), prayer_space: rng.bool(0.2), fitness: rng.pick(["daily", "sometimes", "never"]),
    wfh_needs_quiet: rng.bool(0.5), room_type: rng.pick(["private", "private", "shared", "either"]), furnishing: rng.pick(["furnished", "semi", "any"]),
  };
  const loc = rng.sample(LOCALITIES, rng.int(2, 4)).map((l) => l.slug);
  const base = rng.round(rng.int(9000, 28000), 1000);
  const bios = [
    "Plant parent, weekend trekker and decent cook. Looking for a chill, clean place.",
    "Night-owl coder who keeps shared spaces spotless. Big on board games.",
    "Early riser, yoga in the morning, quiet evenings. Happy to split chores fairly.",
    "Foodie who loves hosting small dinners. Respectful of space and sleep.",
    "Moved to Bangalore for work — want a flatmate who's friendly but independent.",
    "Final-year student, mostly in labs. Need a calm place close to campus.",
  ];
  return {
    user_id: id, traits,
    dealbreakers: { flatmate_gender: rng.pick(["any", "any", gender === "woman" ? "women" : "men"]), no_smokers: traits.smoking === "no" ? rng.bool(0.6) : false, no_pets: traits.pets === "no", veg_kitchen: traits.diet === "jain" || (traits.diet === "veg" && rng.bool(0.4)) },
    weights: {}, budget_min: base, budget_max: base + rng.round(rng.int(4000, 12000), 1000), preferred_localities: loc,
    move_in_date: iso(rng.int(5, 60)).slice(0, 10), looking_for_flatmate: true, women_only: gender === "woman" && rng.bool(0.25),
    bio: rng.pick(bios), photos: [portrait], completeness: rng.int(70, 100), updated_at: iso(-rng.int(0, 20)),
  };
}

