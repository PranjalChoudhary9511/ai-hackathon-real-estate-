/**
 * Every Space pricing — the single source of truth for the cards, the comparison table and the
 * "broker maths" calculator on /pricing.
 *
 * Model: flat subscriptions, no brokerage, no commission, no token money. Two sides of the
 * marketplace (people looking for a space, people offering one) each get three plans.
 * All prices are in ₹ and include GST. A year costs ten months (two months free).
 *
 * NOTE: plan limits below describe the offer. In-app enforcement and online checkout are not
 * wired up yet — see the pricing README note in the PR / hand-off.
 */

export type Audience = "seeker" | "owner";
export type Billing = "monthly" | "yearly";
export type TierId = "free" | "plus" | "pro";

/** Months billed for one year of a paid plan. */
export const YEAR_MONTHS_BILLED = 10;

export interface Plan {
  id: string;
  tier: TierId;
  audience: Audience;
  name: string;
  /** Short italic line under the name. */
  tagline: string;
  /** Who it is for, one sentence. */
  blurb: string;
  /** ₹ per month when billed monthly. 0 = free forever. */
  monthly: number;
  cta: string;
  /** Where the free plan's button goes. Paid plans open sign-up / checkout. */
  freeHref?: string;
  badge?: string;
  /** "Everything in …" line shown above the feature list. */
  inherits?: string;
  features: { text: string; hint?: string }[];
}

export const PLANS: Plan[] = [
  /* ─────────────── People looking for a space ─────────────── */
  {
    id: "seeker-free",
    tier: "free",
    audience: "seeker",
    name: "Explorer",
    tagline: "Look around. Properly.",
    blurb: "Everything you need to start looking — verified homes, real tours, no sign-up wall.",
    monthly: 0,
    cta: "Start exploring",
    freeHref: "/search?mode=rent",
    features: [
      { text: "Every verified home, office & co-living listing" },
      { text: "360° room-by-room tours + floor plan" },
      { text: "40 headline facts per listing", hint: "Rent, deposit, water, power backup, house rules and more" },
      { text: "Save up to 10 homes" },
      { text: "Book visits free — 2 upcoming at a time" },
      { text: "Message owners — phone stays private" },
      { text: "Browse flatmates, 10 profiles a day" },
    ],
  },
  {
    id: "seeker-plus",
    tier: "plus",
    audience: "seeker",
    name: "Insider",
    tagline: "See what the listing doesn't say.",
    blurb: "For anyone in an active hunt: the full fact sheet, the street at night, and first look at new homes.",
    monthly: 999,
    cta: "Get Insider",
    badge: "Most chosen",
    inherits: "Everything in Explorer, plus",
    features: [
      { text: "All 120+ verified facts", hint: "Water hours, power cuts, noise, flood history, legal documents" },
      { text: "3D neighbourhood — day & night street view" },
      { text: "First look: new listings 24 hours early" },
      { text: "Unlimited saved homes & upcoming visits" },
      { text: "Compare up to 4 homes side by side" },
      { text: "Flatmate matching with compatibility scores" },
      { text: "Family-fit score for every home" },
    ],
  },
  {
    id: "seeker-pro",
    tier: "pro",
    audience: "seeker",
    name: "Concierge",
    tagline: "Your own home-hunting desk.",
    blurb: "Hand the legwork to us. An advisor and an AI concierge shortlist, book and double-check for you.",
    monthly: 2099,
    cta: "Get Concierge",
    inherits: "Everything in Insider, plus",
    features: [
      { text: "AI concierge that shortlists & books visits for you" },
      { text: "Front-of-queue visit slots" },
      { text: "2 on-site fact re-checks a month", hint: "We re-verify any listing's facts in person before you visit" },
      { text: "Rental agreement drafting & e-stamp help" },
      { text: "A named home advisor on chat" },
      { text: "Move-in planner: utilities, address proof, checklist" },
    ],
  },

  /* ─────────────── People offering a space ─────────────── */
  {
    id: "owner-free",
    tier: "free",
    audience: "owner",
    name: "Starter",
    tagline: "One home. Zero fees.",
    blurb: "List a single property, get verified, and meet real tenants without paying a broker a rupee.",
    monthly: 0,
    cta: "List for free",
    freeHref: "/sell",
    features: [
      { text: "1 active listing" },
      { text: "Owner KYC & ownership verification" },
      { text: "Up to 10 photos + a floor plan" },
      { text: "Self-serve visit calendar" },
      { text: "Messages — phone shared only when both opt in" },
      { text: "Basic view & save counts" },
    ],
  },
  {
    id: "owner-plus",
    tier: "plus",
    audience: "owner",
    name: "Host",
    tagline: "Let your home do the talking.",
    blurb: "For owners who want a tenant fast — a 360° tour, boosted placement and pre-screened enquiries.",
    monthly: 999,
    cta: "Get Host",
    badge: "Most chosen",
    inherits: "Everything in Starter, plus",
    features: [
      { text: "Up to 3 active listings" },
      { text: "360° tour hosting — upload phone photo-spheres" },
      { text: "AI photo tagging & quality checks" },
      { text: "Boosted placement + “Featured” badge" },
      { text: "Tenant pre-screening against your house rules" },
      { text: "24-hour priority verification" },
      { text: "Full analytics: views, saves, visit conversion" },
    ],
  },
  {
    id: "owner-pro",
    tier: "pro",
    audience: "owner",
    name: "Portfolio",
    tagline: "Run it like a business.",
    blurb: "For landlords, builders and managers with many doors — a team, a shoot, and a person who picks up.",
    monthly: 2099,
    cta: "Get Portfolio",
    inherits: "Everything in Host, plus",
    features: [
      { text: "Up to 15 active listings" },
      { text: "1 on-site 360° shoot a month, done by us" },
      { text: "3 team seats with roles" },
      { text: "Bulk import & bulk re-confirm in one tap" },
      { text: "Rent agreement drafting & e-sign" },
      { text: "A dedicated account manager" },
      { text: "Priority support line" },
    ],
  },
];

export function plansFor(audience: Audience) {
  return PLANS.filter((p) => p.audience === audience);
}

export function yearlyTotal(p: Plan) {
  return p.monthly * YEAR_MONTHS_BILLED;
}
export function yearlyPerMonth(p: Plan) {
  return Math.round(yearlyTotal(p) / 12);
}
export function yearlySaving(p: Plan) {
  return p.monthly * 12 - yearlyTotal(p);
}

/* ─────────────── Comparison table ─────────────── */

/** A cell is a boolean (✓ / —) or a short string ("3", "Unlimited"). One value per tier: [free, plus, pro]. */
export type Cell = boolean | string;
export interface CompareRow {
  label: string;
  hint?: string;
  v: [Cell, Cell, Cell];
}
export interface CompareGroup {
  title: string;
  rows: CompareRow[];
}

export const COMPARE: Record<Audience, CompareGroup[]> = {
  seeker: [
    {
      title: "Discover",
      rows: [
        { label: "Verified listings", v: ["All", "All", "All"] },
        { label: "360° tours & floor plans", v: [true, true, true] },
        { label: "Verified facts per listing", hint: "Every fact shows who verified it and when", v: ["40", "120+", "120+"] },
        { label: "3D neighbourhood, day & night", v: [false, true, true] },
        { label: "First look at new listings", v: [false, "24 h early", "24 h early"] },
        { label: "Family-fit score", v: [false, true, true] },
      ],
    },
    {
      title: "Shortlist & visit",
      rows: [
        { label: "Saved homes", v: ["10", "Unlimited", "Unlimited"] },
        { label: "Upcoming visits at a time", v: ["2", "Unlimited", "Unlimited"] },
        { label: "Compare side by side", v: ["2 homes", "4 homes", "4 homes"] },
        { label: "Front-of-queue visit slots", v: [false, false, true] },
        { label: "On-site fact re-checks", v: [false, false, "2 / month"] },
      ],
    },
    {
      title: "People",
      rows: [
        { label: "Message owners", v: [true, true, true] },
        { label: "Flatmate browsing", v: ["10 / day", "Unlimited", "Unlimited"] },
        { label: "Compatibility scores", v: [false, true, true] },
        { label: "Named home advisor", v: [false, false, true] },
      ],
    },
    {
      title: "Done for you",
      rows: [
        { label: "AI concierge books visits for you", v: [false, false, true] },
        { label: "Rental agreement & e-stamp help", v: [false, false, true] },
        { label: "Move-in planner", v: [false, false, true] },
      ],
    },
  ],
  owner: [
    {
      title: "Listings",
      rows: [
        { label: "Active listings", v: ["1", "3", "15"] },
        { label: "Owner KYC & ownership check", v: [true, true, true] },
        { label: "Photos per listing", v: ["10", "Unlimited", "Unlimited"] },
        { label: "360° tour hosting", v: [false, true, true] },
        { label: "On-site 360° shoot by us", v: [false, false, "1 / month"] },
        { label: "Bulk import & re-confirm", v: [false, false, true] },
      ],
    },
    {
      title: "Reach",
      rows: [
        { label: "Boosted placement + Featured badge", v: [false, true, true] },
        { label: "AI photo tagging & quality checks", v: [false, true, true] },
        { label: "Verification turnaround", v: ["3 days", "24 hours", "24 hours"] },
      ],
    },
    {
      title: "Tenants",
      rows: [
        { label: "Self-serve visit calendar", v: [true, true, true] },
        { label: "Phone shared only when both opt in", v: [true, true, true] },
        { label: "Pre-screening against house rules", v: [false, true, true] },
        { label: "Rent agreement drafting & e-sign", v: [false, false, true] },
      ],
    },
    {
      title: "Insight & support",
      rows: [
        { label: "Listing analytics", v: ["Views & saves", "Full funnel", "Full funnel"] },
        { label: "Team seats", v: ["1", "1", "3"] },
        { label: "Support", v: ["Help centre", "Chat", "Account manager"] },
      ],
    },
  ],
};

/* ─────────────── Broker maths ─────────────── */

/** A broker in Bangalore typically asks for up to one month's rent. */
export const BROKER_MONTHS = 1;
/** How many months of the middle plan we compare against the broker fee. */
export const COMPARE_MONTHS = 2;

export function brokerMaths(audience: Audience, rent: number) {
  const plus = plansFor(audience).find((p) => p.tier === "plus")!;
  const brokerFee = rent * BROKER_MONTHS;
  const ours = plus.monthly * COMPARE_MONTHS;
  const saved = Math.max(0, brokerFee - ours);
  return { plus, brokerFee, ours, saved, pctLess: brokerFee > 0 ? Math.round((saved / brokerFee) * 100) : 0 };
}

export const PRICING_FAQ: { q: string; a: string }[] = [
  {
    q: "Why a subscription instead of a brokerage?",
    a: "A broker only earns when you close a deal — so their incentive is the commission, not your fit. We charge a flat monthly fee for the platform and the verification behind it, and we never take a cut of rent, deposit or sale price. Our incentive is that you actually trust what you see.",
  },
  {
    q: "Do I need to pay to see a home or book a visit?",
    a: "No. Explorer and Starter are free for good: you can browse every verified listing, walk through the 360° tours, book visits (two upcoming at a time) and message owners. Paid plans add depth, speed and done-for-you help.",
  },
  {
    q: "What does a typical house hunt cost?",
    a: "Most people hunt for a month or two. Two months of Insider is ₹1,998 in total. A broker typically asks for up to a month's rent — for a ₹35,000 flat, that's ₹35,000. Use the calculator above with your own budget.",
  },
  {
    q: "Can I cancel any time?",
    a: "Yes. Cancel from your account whenever you like and you keep your plan until the period you paid for ends. Yearly plans are billed for ten months and give you twelve — two months free.",
  },
  {
    q: "Are the prices inclusive of GST?",
    a: "Yes. The price you see is the price you pay — 18% GST is already inside it, with no add-ons at checkout.",
  },
  {
    q: "What if I find a home in the first week?",
    a: "Then you only paid for a month at most — and you can cancel the same day. We'd rather you leave happy than stay out of habit.",
  },
  {
    q: "Do owners pay anything when a tenant is found?",
    a: "Never. No success fee, no commission, no \"first month's rent\". Hosts and Portfolio owners pay the same flat fee whether they fill a flat in a week or in three months.",
  },
  {
    q: "Can I switch plans later?",
    a: "Any time. Upgrade when you need more, drop back to the free plan when you don't. Your saved homes, visits and chats stay with your account.",
  },
];
