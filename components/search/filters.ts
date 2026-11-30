/** Declarative filter config shared by the filter bar and drawer. Keys map 1:1 to URL params read by lib/data/properties.ts. */
export type FilterOption = { value: string; label: string };
export type FilterDef =
  | { key: string; label: string; type: "toggle"; hint?: string }
  | { key: string; label: string; type: "chips"; options: FilterOption[]; multi?: boolean }
  | { key: string; label: string; type: "select"; options: FilterOption[] }
  | { key: string; label: string; type: "date" }
  | { key: string; label: string; type: "number"; placeholder?: string };

export const MODES = [
  { id: "rent", label: "Rent" },
  { id: "buy", label: "Buy" },
  { id: "workspace", label: "Workspace" },
  { id: "coliving", label: "Co-living" },
] as const;

export const BUDGETS: Record<string, FilterOption[]> = {
  rent: [10000, 15000, 20000, 30000, 40000, 60000, 100000, 200000].map((v) => ({ value: String(v), label: `₹${v >= 100000 ? `${v / 100000}L` : `${v / 1000}k`}` })),
  coliving: [8000, 10000, 15000, 20000, 25000, 35000].map((v) => ({ value: String(v), label: `₹${v / 1000}k` })),
  buy: [3e6, 5e6, 7.5e6, 1e7, 1.5e7, 2e7, 3e7, 5e7, 1e8].map((v) => ({ value: String(v), label: v >= 1e7 ? `₹${v / 1e7} Cr` : `₹${v / 1e5} L` })),
  workspace: [8000, 12000, 20000, 50000, 100000, 300000, 1000000].map((v) => ({ value: String(v), label: `₹${v >= 100000 ? `${v / 100000}L` : `${v / 1000}k`}` })),
};

export const FILTER_GROUPS: { title: string; modes?: string[]; filters: FilterDef[] }[] = [
  {
    title: "Basics",
    filters: [
      { key: "category", label: "Property type", type: "chips", multi: true, options: [
        { value: "apartment", label: "Apartment" }, { value: "independent_house", label: "Independent house" }, { value: "villa", label: "Villa" },
        { value: "pg", label: "PG" }, { value: "coliving", label: "Co-living" }, { value: "office", label: "Office" }, { value: "coworking", label: "Coworking" }, { value: "retail", label: "Retail" },
      ] },
      { key: "furnishing", label: "Furnishing", type: "chips", multi: true, options: [{ value: "furnished", label: "Furnished" }, { value: "semi", label: "Semi-furnished" }, { value: "unfurnished", label: "Unfurnished" }] },
      { key: "tenant", label: "Who can move in", type: "chips", options: [{ value: "family", label: "Family" }, { value: "bachelors", label: "Bachelors" }, { value: "women", label: "Women" }, { value: "company", label: "Company lease" }] },
      { key: "minarea", label: "Min. area (sq ft)", type: "number", placeholder: "e.g. 1000" },
      { key: "available", label: "Available by", type: "date" },
      { key: "deposit", label: "Max deposit", type: "chips", options: [{ value: "1", label: "≤1 month" }, { value: "2", label: "≤2 months" }, { value: "3", label: "≤3 months (Rent Act cap)" }, { value: "6", label: "≤6 months" }] },
    ],
  },
  {
    title: "Trust",
    filters: [
      { key: "verified", label: "Verified by Every Space only", type: "toggle" },
      { key: "fresh", label: "Owner confirmed in last 7 days", type: "toggle" },
      { key: "newproject", label: "New launches (RERA)", type: "toggle" },
    ],
  },
  {
    title: "Water & power",
    filters: [
      { key: "water24", label: "24×7 running water", type: "toggle" },
      { key: "cauvery", label: "Cauvery (BWSSB) connection", type: "toggle" },
      { key: "backup", label: "Full DG power backup", type: "toggle" },
      { key: "maxcuts", label: "Power cuts / month", type: "chips", options: [{ value: "0", label: "None" }, { value: "2", label: "≤2" }, { value: "5", label: "≤5" }] },
      { key: "pgas", label: "Piped gas", type: "toggle" },
    ],
  },
  {
    title: "House rules",
    modes: ["rent", "coliving", ""],
    filters: [
      { key: "bachelors", label: "Bachelors allowed", type: "toggle" },
      { key: "nonveg", label: "Non-veg cooking allowed", type: "toggle" },
      { key: "pets", label: "Pets allowed", type: "toggle" },
      { key: "visitors", label: "Visitors anytime", type: "toggle" },
      { key: "nocurfew", label: "No gate curfew", type: "toggle" },
    ],
  },
  {
    title: "Amenities",
    filters: [
      { key: "gated", label: "Gated community", type: "toggle" },
      { key: "pool", label: "Swimming pool", type: "toggle" },
      { key: "gym", label: "Gym", type: "toggle" },
      { key: "househelp", label: "House help available", type: "toggle" },
      { key: "ev", label: "EV charging", type: "toggle" },
      { key: "fiber", label: "Broadband speed", type: "chips", options: [{ value: "300", label: "300 Mbps+" }, { value: "1000", label: "1 Gbps" }] },
    ],
  },
  {
    title: "Commute & environment",
    filters: [
      { key: "metro", label: "Metro within", type: "chips", options: [{ value: "0.5", label: "500 m" }, { value: "1", label: "1 km" }, { value: "2", label: "2 km" }, { value: "5", label: "5 km" }] },
      { key: "zone", label: "Area of the city", type: "chips", multi: true, options: ["Central", "East", "ORR", "South", "West", "North"].map((z) => ({ value: z, label: z === "ORR" ? "ORR / South-East" : z })) },
      { key: "flood", label: "Low flood-risk localities only", type: "toggle" },
      { key: "noflood", label: "No waterlogging in last 3 years", type: "toggle" },
    ],
  },
  {
    title: "Workspace",
    modes: ["workspace"],
    filters: [
      { key: "seats", label: "Min. seats", type: "number", placeholder: "e.g. 20" },
      { key: "access247", label: "24×7 access", type: "toggle" },
    ],
  },
];

export const DRAWER_KEYS = FILTER_GROUPS.flatMap((g) => g.filters.map((f) => f.key));
