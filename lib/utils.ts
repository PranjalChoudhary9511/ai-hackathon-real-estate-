import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** ₹ formatting in Indian style: 42,000 · 1.8 Cr · 85 L */
export function formatINR(value: number, opts: { compact?: boolean } = {}) {
  if (!Number.isFinite(value)) return "—";
  if (opts.compact) {
    if (value >= 1e7) return `₹${trimZeros((value / 1e7).toFixed(2))} Cr`;
    if (value >= 1e5) return `₹${trimZeros((value / 1e5).toFixed(1))} L`;
    if (value >= 1e3) return `₹${trimZeros((value / 1e3).toFixed(1))}k`;
  }
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function trimZeros(s: string) {
  return s.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
}

export function priceLabel(p: { intent: string; price: number; category: string }) {
  if (p.category === "coworking") return `from ${formatINR(p.price)}/seat`;
  if (p.intent === "sale") return formatINR(p.price, { compact: true });
  return `${formatINR(p.price)}/mo`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Haversine distance in km */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function walkMinutes(km: number) {
  return Math.max(1, Math.round((km / 4.8) * 60));
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Current epoch ms. A named helper so request-time server code reads intentionally. */
export function nowMs() {
  return Date.now();
}

export function daysAgo(iso: string | null | undefined) {
  if (!iso) return null;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return Math.max(0, d);
}

export function relativeDays(iso: string | null | undefined) {
  const d = daysAgo(iso);
  if (d === null) return "never";
  if (d === 0) return "today";
  if (d === 1) return "yesterday";
  return `${d} days ago`;
}

export const CATEGORY_LABEL: Record<string, string> = {
  apartment: "Apartment",
  villa: "Villa",
  independent_house: "Independent house",
  pg: "PG",
  coliving: "Co-living",
  office: "Office",
  coworking: "Coworking",
  retail: "Retail",
};

export const INTENT_LABEL: Record<string, string> = {
  rent: "For rent",
  sale: "For sale",
  lease: "For lease",
};

export function isCommercial(category: string) {
  return category === "office" || category === "coworking" || category === "retail";
}
