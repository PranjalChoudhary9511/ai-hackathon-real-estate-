import type { MetricDefinition, MetricType } from "@/lib/types";

type D = [key: string, label: string, type: MetricType, extra?: Partial<MetricDefinition>];

const groups: Record<string, D[]> = {
  Water: [
    ["water_source", "Primary water source", "enum", { options: ["Cauvery (BWSSB)", "Borewell", "Cauvery + Borewell", "Tanker", "Borewell + Tanker"] }],
    ["water_supply_hours", "Water supply hours / day", "hours", { unit: "hrs", better: "higher" }],
    ["water_24x7", "24×7 running water", "bool"],
    ["cauvery_stage_v", "Cauvery Stage V connection", "bool"],
    ["tanker_cost_month", "Avg. tanker cost / month", "number", { unit: "₹", better: "lower" }],
    ["tanker_days_month", "Tanker days / month (summer)", "number", { unit: "days", better: "lower" }],
    ["water_hardness", "Water hardness", "enum", { options: ["Soft", "Moderate", "Hard"] }],
    ["water_tds", "TDS at tap", "number", { unit: "ppm", better: "lower" }],
    ["ro_purifier", "RO purifier installed", "bool"],
    ["hot_water", "Geyser / solar hot water", "enum", { options: ["Geyser", "Solar", "Solar + Geyser", "None"] }],
    ["rwh", "Rainwater harvesting", "bool"],
    ["stp", "Sewage treatment plant (STP)", "bool"],
    ["overhead_tank_litres", "Overhead tank capacity", "number", { unit: "L", better: "higher" }],
  ],
  Power: [
    ["power_cuts_month", "BESCOM cuts / month", "number", { unit: "cuts", better: "lower" }],
    ["avg_cut_minutes", "Avg. cut duration", "number", { unit: "min", better: "lower" }],
    ["power_backup", "Power backup", "enum", { options: ["Full DG backup", "Lifts & common areas", "Inverter only", "None"] }],
    ["dg_backup_pct", "DG backup coverage", "number", { unit: "%", better: "higher" }],
    ["inverter", "Inverter in flat", "bool"],
    ["sanctioned_load_kw", "Sanctioned load", "number", { unit: "kW", better: "higher" }],
    ["prepaid_meter", "Separate / prepaid meter", "bool"],
    ["solar_common", "Solar for common areas", "bool"],
    ["ev_charging", "EV charging point", "bool"],
    ["piped_gas", "Piped gas (GAIL)", "bool"],
  ],
  Connectivity: [
    ["fiber_isps", "Fibre ISPs available", "text", { hint: "e.g. ACT, Airtel, Jio" }],
    ["max_broadband_mbps", "Max broadband speed", "number", { unit: "Mbps", better: "higher" }],
    ["mobile_signal_jio", "Jio indoor signal", "rating", { better: "higher" }],
    ["mobile_signal_airtel", "Airtel indoor signal", "rating", { better: "higher" }],
    ["mobile_signal_vi", "Vi indoor signal", "rating", { better: "higher" }],
    ["intercom", "Intercom / app gate", "bool"],
    ["dth_cable", "DTH / cable ready", "bool"],
  ],
  "Building & structure": [
    ["construction_year", "Year built", "number", { better: "higher" }],
    ["builder", "Builder / developer", "text"],
    ["lifts", "Lifts", "number", { better: "higher" }],
    ["stretcher_lift", "Stretcher-sized lift", "bool"],
    ["ceiling_height_ft", "Ceiling height", "number", { unit: "ft", better: "higher" }],
    ["flooring", "Flooring", "enum", { options: ["Vitrified tiles", "Marble", "Granite", "Wooden", "Mosaic"] }],
    ["seepage", "Seepage / damp issues", "bool", { better: "lower" }],
    ["natural_light", "Natural light", "rating", { better: "higher" }],
    ["ventilation", "Cross ventilation", "rating", { better: "higher" }],
    ["earthquake_zone", "Seismic zone", "enum", { options: ["Zone II", "Zone III"] }],
    ["units_in_society", "Units in society", "number" ],
    ["parking_covered", "Covered parking slots", "number", { better: "higher" }],
    ["visitor_parking", "Visitor parking", "bool"],
    ["two_wheeler_parking", "Two-wheeler parking", "bool"],
  ],
  "Safety & security": [
    ["security_24x7", "24×7 security guards", "bool"],
    ["cctv", "CCTV in common areas", "bool"],
    ["gated", "Gated community", "bool"],
    ["fire_noc", "Fire NOC", "bool"],
    ["fire_sprinklers", "Sprinklers & extinguishers", "bool"],
    ["women_safety_score", "Women-safety score (night)", "rating", { better: "higher" }],
    ["police_station_km", "Nearest police station", "number", { unit: "km", better: "lower" }],
    ["street_lighting", "Street lighting", "rating", { better: "higher" }],
    ["video_door_phone", "Video door phone", "bool"],
    ["smart_lock", "Smart lock", "bool"],
  ],
  "House rules": [
    ["bachelors_allowed", "Bachelors allowed", "bool"],
    ["nonveg_allowed", "Non-veg cooking allowed", "bool"],
    ["pets_allowed", "Pets allowed", "bool"],
    ["visitors_allowed", "Visitors allowed", "enum", { options: ["Anytime", "Till 10 pm", "Daytime only", "Not allowed"] }],
    ["overnight_guests", "Overnight guests", "bool"],
    ["gate_curfew", "Gate curfew", "enum", { options: ["None", "11 pm", "10 pm", "9 pm"] }],
    ["couples_allowed", "Unmarried couples allowed", "bool"],
    ["smoking_allowed", "Smoking allowed", "bool"],
    ["drinking_allowed", "Drinking allowed", "bool"],
    ["notice_period_months", "Notice period", "number", { unit: "months", better: "lower" }],
    ["lock_in_months", "Lock-in period", "number", { unit: "months", better: "lower" }],
    ["owner_on_premises", "Owner lives on premises", "bool"],
  ],
  Amenities: [
    ["house_help", "House help available", "bool"],
    ["house_help_cost", "House help cost / month", "number", { unit: "₹", better: "lower" }],
    ["cook_available", "Cook available", "bool"],
    ["washrooms_attached", "Attached washrooms", "number", { better: "higher" }],
    ["western_toilets", "Western toilets", "number", { better: "higher" }],
    ["modular_kitchen", "Modular kitchen", "bool"],
    ["chimney", "Chimney & hob", "bool"],
    ["washing_machine", "Washing machine", "bool"],
    ["fridge", "Refrigerator", "bool"],
    ["ac_rooms", "Rooms with AC", "number", { better: "higher" }],
    ["wardrobes", "Wardrobes", "number", { better: "higher" }],
    ["swimming_pool", "Swimming pool", "bool"],
    ["gym", "Gym", "bool"],
    ["clubhouse", "Clubhouse", "bool"],
    ["kids_play_area", "Kids' play area", "bool"],
    ["jogging_track", "Jogging track", "bool"],
    ["garden", "Garden / landscaped area", "bool"],
    ["balcony_view", "Balcony view", "enum", { options: ["Lake", "Garden", "City", "Road", "Building", "None"] }],
    ["sports_courts", "Sports courts", "text"],
    ["coworking_lounge", "Co-working lounge", "bool"],
    ["convenience_store", "In-society store", "bool"],
    ["laundry_service", "Laundry service", "bool"],
    ["housekeeping_common", "Common-area housekeeping", "bool"],
    ["pooja_space", "Pooja / prayer space", "bool"],
  ],
  "Commute & access": [
    ["metro_walk_min", "Walk to metro", "number", { unit: "min", better: "lower" }],
    ["bus_stop_min", "Walk to bus stop", "number", { unit: "min", better: "lower" }],
    ["airport_min", "Drive to airport (off-peak)", "number", { unit: "min", better: "lower" }],
    ["orr_peak_min", "ORR peak-hour drive", "number", { unit: "min", better: "lower" }],
    ["railway_km", "Nearest railway station", "number", { unit: "km", better: "lower" }],
    ["cab_wait_min", "Avg. cab wait", "number", { unit: "min", better: "lower" }],
    ["road_width_ft", "Approach road width", "number", { unit: "ft", better: "higher" }],
    ["auto_availability", "Auto availability", "rating", { better: "higher" }],
  ],
  Environment: [
    ["flood_risk", "Flood risk", "enum", { options: ["Low", "Medium", "High"] }],
    ["waterlogging_history", "Waterlogging in last 3 yrs", "bool", { better: "lower" }],
    ["aqi_avg", "Avg. AQI", "number", { better: "lower" }],
    ["noise_db", "Avg. noise level", "number", { unit: "dB", better: "lower" }],
    ["green_cover", "Green cover nearby", "rating", { better: "higher" }],
    ["mosquito_level", "Mosquito level", "rating", { better: "lower" }],
    ["garbage_collection", "Daily garbage pickup", "bool"],
    ["construction_nearby", "Active construction nearby", "bool", { better: "lower" }],
  ],
  "Legal & documents": [
    ["khata", "Khata", "enum", { options: ["A Khata", "B Khata", "e-Khata"] }],
    ["rera_registered", "K-RERA registered", "bool"],
    ["oc_received", "Occupancy certificate (OC)", "bool"],
    ["cc_received", "Completion certificate (CC)", "bool"],
    ["bbmp_limits", "Within BBMP / GBA limits", "bool"],
    ["encumbrance_free", "EC clear (13 yrs)", "bool"],
    ["bank_approved", "Bank loan approved", "text", { hint: "e.g. SBI, HDFC" }],
    ["rent_agreement", "Registered rent agreement", "bool"],
  ],
  Costs: [
    ["maintenance_month", "Maintenance / month", "number", { unit: "₹", better: "lower" }],
    ["electricity_avg_bill", "Avg. electricity bill", "number", { unit: "₹", better: "lower" }],
    ["water_bill", "Water bill / month", "number", { unit: "₹", better: "lower" }],
    ["deposit_months", "Security deposit", "number", { unit: "months", better: "lower" }],
    ["brokerage", "Brokerage", "enum", { options: ["Zero brokerage"] }],
    ["property_tax_year", "Property tax / year", "number", { unit: "₹", better: "lower" }],
    ["move_in_charges", "Society move-in charges", "number", { unit: "₹", better: "lower" }],
    ["annual_hike_pct", "Annual rent hike", "number", { unit: "%", better: "lower" }],
  ],
  Workspace: [
    ["seats_total", "Total seats", "number", { better: "higher" }],
    ["cabins", "Private cabins", "number", { better: "higher" }],
    ["meeting_rooms", "Meeting rooms", "number", { better: "higher" }],
    ["conference_capacity", "Largest conference room", "number", { unit: "people", better: "higher" }],
    ["access_24x7", "24×7 access", "bool"],
    ["phone_booths", "Phone booths", "number", { better: "higher" }],
    ["pantry", "Pantry & free coffee", "bool"],
    ["redundant_internet", "Redundant internet lines", "bool"],
    ["it_support", "On-site IT support", "bool"],
    ["reception", "Reception & mail handling", "bool"],
    ["gst_billing", "GST invoice", "bool"],
    ["server_room", "Server room", "bool"],
  ],
};

const OFFICE_ONLY = new Set(["Workspace"]);
const HOME_ONLY = new Set(["House rules"]);

export const METRIC_GROUPS = Object.keys(groups);

export const METRIC_DEFINITIONS: MetricDefinition[] = Object.entries(groups).flatMap(([group, rows]) =>
  rows.map(([key, label, type, extra]) => ({
    key,
    label,
    group,
    type,
    applies_to: OFFICE_ONLY.has(group) ? "office" : HOME_ONLY.has(group) ? "home" : "all",
    ...extra,
  })),
);

export const METRIC_BY_KEY: Record<string, MetricDefinition> = Object.fromEntries(
  METRIC_DEFINITIONS.map((m) => [m.key, m]),
);

export const GROUP_ICON: Record<string, string> = {
  Water: "Droplets",
  Power: "Zap",
  Connectivity: "Wifi",
  "Building & structure": "Building2",
  "Safety & security": "ShieldCheck",
  "House rules": "ScrollText",
  Amenities: "Sparkles",
  "Commute & access": "TrainFront",
  Environment: "Leaf",
  "Legal & documents": "FileCheck2",
  Costs: "IndianRupee",
  Workspace: "Briefcase",
};

export function metricsFor(category: string) {
  const office = ["office", "coworking", "retail"].includes(category);
  return METRIC_DEFINITIONS.filter((m) => m.applies_to === "all" || (office ? m.applies_to === "office" : m.applies_to === "home"));
}

/** Is a value "good" (for green/red honesty display). */
export function metricTone(def: MetricDefinition, value: unknown): "good" | "bad" | "neutral" {
  if (value === null || value === undefined || value === "") return "neutral";
  if (def.type === "bool") {
    const positive = def.better === "lower" ? !value : !!value;
    return positive ? "good" : "bad";
  }
  if (def.key === "flood_risk") return value === "Low" ? "good" : value === "High" ? "bad" : "neutral";
  if (def.key === "power_backup") return value === "Full DG backup" ? "good" : value === "None" ? "bad" : "neutral";
  return "neutral";
}

export function formatMetric(def: MetricDefinition, value: unknown): string {
  if (value === null || value === undefined || value === "") return "Not shared";
  if (def.type === "bool") return value ? "Yes" : "No";
  if (def.type === "rating") return `${value}/5`;
  if (def.type === "number" || def.type === "hours") {
    const n = Number(value);
    if (def.key === "construction_year") return String(n); // a year, not a quantity: "2016", not "2,016"
    if (def.unit === "₹") return `₹${n.toLocaleString("en-IN")}`;
    return def.unit ? `${n.toLocaleString("en-IN")} ${def.unit}` : n.toLocaleString("en-IN");
  }
  return String(value);
}
