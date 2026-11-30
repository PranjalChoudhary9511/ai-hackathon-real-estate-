/* Canonical domain model — mirrors supabase/migrations/0001_init.sql (snake_case columns). */

export type Role = "seeker" | "seller" | "admin";
export type KycStatus = "none" | "pending" | "verified" | "rejected";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  roles: Role[];
  kyc_status: KycStatus;
  response_rate: number; // 0..100
  is_demo: boolean;
  created_at: string;
}

/* ---------- Lifestyle / flatmate ---------- */
export type Gender = "woman" | "man" | "nonbinary";
export interface Traits {
  gender?: Gender;
  age?: number;
  occupation?: "student" | "working" | "freelancer" | "founder";
  company_or_college?: string;
  work_mode?: "office" | "hybrid" | "remote";
  diet?: "veg" | "eggetarian" | "nonveg" | "jain" | "vegan";
  cooking?: "daily" | "sometimes" | "never";
  smoking?: "no" | "outside" | "yes";
  drinking?: "no" | "social" | "regular";
  sleep?: "early" | "flexible" | "late"; // early bird … night owl
  cleanliness?: number; // 1..5
  guests?: "rarely" | "sometimes" | "often";
  noise?: number; // tolerance 1..5
  social?: number; // 1 introvert .. 5 extrovert
  pets?: "have" | "love" | "ok" | "no";
  languages?: string[];
  hobbies?: string[];
  festivals?: string[];
  prayer_space?: boolean;
  fitness?: "daily" | "sometimes" | "never";
  wfh_needs_quiet?: boolean;
  room_type?: "private" | "shared" | "either";
  furnishing?: "furnished" | "semi" | "unfurnished" | "any";
  commute_to?: { label: string; lat: number; lng: number } | null;
  [k: string]: unknown;
}
export interface Dealbreakers {
  flatmate_gender?: "women" | "men" | "any";
  no_smokers?: boolean;
  no_pets?: boolean;
  veg_kitchen?: boolean;
  no_drinking?: boolean;
  [k: string]: unknown;
}
export interface LifestyleProfile {
  user_id: string;
  traits: Traits;
  dealbreakers: Dealbreakers;
  weights: Record<string, number>;
  budget_min: number;
  budget_max: number;
  preferred_localities: string[]; // locality slugs
  move_in_date: string | null;
  looking_for_flatmate: boolean;
  women_only: boolean;
  bio: string;
  photos: string[];
  completeness: number;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  owner_id: string;
  name: string;
  relation: string;
  age: number | null;
  avatar_color: string;
  traits: Traits;
  needs: {
    commute_to?: { label: string; lat: number; lng: number } | null;
    min_bedrooms?: number;
    accessibility?: boolean; // lift / ground floor
    schools_nearby?: boolean;
    hospital_nearby?: boolean;
    veg_kitchen?: boolean;
    pets?: boolean;
    budget_share?: number;
    quiet?: boolean;
    gym?: boolean;
    [k: string]: unknown;
  };
  created_at: string;
}

/* ---------- Places ---------- */
export interface Locality {
  id: string;
  slug: string;
  name: string;
  zone: "Central" | "East" | "ORR" | "South" | "West" | "North";
  lat: number;
  lng: number;
  avg_rent_2bhk: number;
  avg_price_sqft: number;
  metro_station: string | null;
  metro_line: string | null;
  metro_km: number;
  flood_risk: "low" | "medium" | "high";
  water_score: number; // 1..10
  power_score: number; // 1..10
  aqi: number;
  blurb: string;
  image_url: string;
}

export type PoiCategory =
  | "grocery"
  | "school"
  | "hospital"
  | "metro"
  | "gym"
  | "cafe"
  | "park"
  | "atm"
  | "pharmacy"
  | "restaurant";
export interface Poi {
  id: string;
  locality_id: string;
  category: PoiCategory;
  name: string;
  lat: number;
  lng: number;
}

/* ---------- Property ---------- */
export type Intent = "rent" | "sale" | "lease";
export type Category =
  | "apartment"
  | "villa"
  | "independent_house"
  | "pg"
  | "coliving"
  | "office"
  | "coworking"
  | "retail";
export type ListingStatus = "draft" | "pending_review" | "live" | "rented" | "sold" | "archived" | "rejected";

export interface Property {
  id: string;
  owner_id: string;
  slug: string;
  title: string;
  intent: Intent;
  category: Category;
  locality_id: string;
  address: string;
  lat: number;
  lng: number;
  price: number; // rent/month, sale price, or per-seat for coworking
  deposit_months: number;
  maintenance: number;
  area_sqft: number;
  bhk: number; // 0 for commercial
  bathrooms: number;
  balconies: number;
  floor: number;
  total_floors: number;
  furnishing: "furnished" | "semi" | "unfurnished";
  facing: string;
  age_years: number;
  available_from: string;
  tenant_pref: "any" | "family" | "bachelors" | "women" | "men" | "company";
  seats: number | null;
  rera_id: string | null;
  khata: "A" | "B" | "e-khata" | null;
  status: ListingStatus;
  reject_reason: string | null;
  verified_at: string | null;
  last_confirmed_at: string | null;
  cover_url: string;
  description: string;
  highlights: string[];
  view_count: number;
  is_new_project: boolean;
  wizard_step: number;
  created_at: string;
  updated_at: string;
}

export type MetricType = "bool" | "number" | "enum" | "text" | "hours" | "rating";
export interface MetricDefinition {
  key: string;
  label: string;
  group: string;
  type: MetricType;
  unit?: string;
  options?: string[];
  applies_to: "home" | "office" | "all";
  better?: "higher" | "lower"; // for compare highlighting
  hint?: string;
}
export interface PropertyMetric {
  property_id: string;
  key: string;
  value: string | number | boolean | null;
  verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
}

export interface PropertyMedia {
  id: string;
  property_id: string;
  kind: "photo" | "video" | "pano" | "floorplan";
  url: string;
  room: string | null;
  is_representative: boolean;
  captured_at: string | null;
  ai_tags: { room?: string; confidence?: number; features?: string[] } | null;
  quality: { score?: number; issues?: string[] } | null;
  sort: number;
  created_at: string;
}

export interface TourLink {
  to: string; // scene id
  yaw: number; // radians
  pitch: number;
}
export interface TourScene {
  id: string;
  property_id: string;
  room: string;
  pano_url: string;
  thumb_url: string;
  initial_yaw: number;
  links: TourLink[];
  captured_at: string | null;
  sort: number;
}

export interface FloorRoom {
  id: string;
  name: string;
  kind: "living" | "bedroom" | "kitchen" | "bathroom" | "balcony" | "dining" | "utility" | "office" | "meeting" | "lobby" | "foyer";
  x: number; // grid units (0..100)
  y: number;
  w: number;
  h: number;
  area_sqft: number;
  scene_id: string | null;
}
export interface FloorPlan {
  property_id: string;
  width: number;
  height: number;
  rooms: FloorRoom[];
}

export interface ProjectUpdate {
  id: string;
  property_id: string;
  date: string;
  title: string;
  body: string;
  image_url: string;
  progress: number;
}

/* ---------- Visits ---------- */
export interface VisitSlot {
  id: string;
  property_id: string;
  weekday: number; // 0 Sun .. 6 Sat
  start_time: string; // "10:00"
  end_time: string; // "13:00"
}
export type VisitStatus = "requested" | "confirmed" | "rescheduled" | "completed" | "cancelled";
export interface Visit {
  id: string;
  property_id: string;
  seeker_id: string;
  starts_at: string;
  mode: "in_person" | "video";
  status: VisitStatus;
  party_size: number;
  notes: string;
  proposed_at: string | null;
  assigned_agent: string | null;
  created_at: string;
  updated_at: string;
}

/* ---------- Engagement ---------- */
export interface Favorite {
  user_id: string;
  property_id: string;
  created_at: string;
}
export interface SavedSearch {
  id: string;
  user_id: string;
  name: string;
  params: Record<string, string>;
  created_at: string;
}
export interface Review {
  id: string;
  property_id: string;
  author_name: string;
  rating: number;
  body: string;
  created_at: string;
}

/* ---------- Flatmates & chat ---------- */
export interface Swipe {
  swiper_id: string;
  target_id: string;
  direction: "like" | "pass" | "superlike";
  created_at: string;
}
export interface Match {
  id: string;
  user_a: string;
  user_b: string;
  score: number;
  created_at: string;
}
export interface Conversation {
  id: string;
  kind: "flatmate" | "property";
  property_id: string | null;
  participants: string[];
  last_message_at: string;
  created_at: string;
}
export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}
export interface ContactShare {
  conversation_id: string;
  user_id: string;
  created_at: string;
}

/* ---------- Trust ---------- */
export interface KycVerification {
  id: string;
  user_id: string;
  method: "digilocker_sandbox" | "aadhaar_okyc_sandbox";
  full_name: string;
  aadhaar_last4: string;
  pan_masked: string | null;
  ref_id: string;
  doc_type: string | null;
  doc_url: string | null;
  doc_name_match: boolean;
  status: KycStatus;
  verified_at: string | null;
  created_at: string;
}

/* ---------- Funnel: lead capture from guests (alerts, owner estimates) ---------- */
export type LeadKind = "search_alert" | "owner_estimate";
export interface Lead {
  id: string;
  email: string;
  kind: LeadKind;
  /** What they asked for: search params, or locality/bhk for an estimate. */
  params: Record<string, string>;
  /** Page the lead came from (path only, no query). */
  source: string;
  user_id: string | null;
  created_at: string;
  /** Double opt-in for alerts: set when they click the confirm link (or save while signed in). */
  confirmed_at?: string | null;
  unsubscribed_at?: string | null;
  /** Last email sent for this lead — used for digests ("new since") and throttling. */
  last_sent_at?: string | null;
}

/* ---------- Local-only auth table (JSON driver) ---------- */
export interface Credential {
  user_id: string;
  email: string;
  password_hash: string;
}

export interface Tables {
  profiles: Profile;
  lifestyle_profiles: LifestyleProfile;
  family_members: FamilyMember;
  localities: Locality;
  pois: Poi;
  properties: Property;
  property_metrics: PropertyMetric;
  property_media: PropertyMedia;
  tour_scenes: TourScene;
  floor_plans: FloorPlan;
  project_updates: ProjectUpdate;
  visit_slots: VisitSlot;
  visits: Visit;
  favorites: Favorite;
  saved_searches: SavedSearch;
  reviews: Review;
  swipes: Swipe;
  matches: Match;
  conversations: Conversation;
  messages: Message;
  contact_shares: ContactShare;
  kyc_verifications: KycVerification;
  credentials: Credential;
  leads: Lead;
}
export type TableName = keyof Tables;
