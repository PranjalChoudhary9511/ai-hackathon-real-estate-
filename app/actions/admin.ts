"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { decideKyc, listingMetrics, reviewListing, verifyMetrics } from "@/lib/data/admin";
import { updateVisit } from "@/lib/data/visits";

async function admin() {
  const u = await getUser();
  if (!u || !u.roles.includes("admin")) throw new Error("Verification desk access only.");
  return u;
}

function refresh() {
  revalidatePath("/admin");
  revalidatePath("/seller");
  revalidatePath("/search");
}

export async function reviewListingAction(id: string, decision: "approve" | "reject", reason?: string) {
  const r = await reviewListing(await admin(), id, decision, reason);
  refresh();
  return r;
}

export async function loadMetricsAction(propertyId: string) {
  await admin();
  return listingMetrics(propertyId);
}

export async function verifyMetricsAction(propertyId: string, keys: string[], verified: boolean) {
  const r = await verifyMetrics(await admin(), propertyId, keys, verified);
  refresh();
  return r;
}

export async function decideKycAction(kycId: string, decision: "verified" | "rejected") {
  const r = await decideKyc(await admin(), kycId, decision);
  refresh();
  return r;
}

export async function assignVisitAction(visitId: string, agent: string) {
  const r = await updateVisit(await admin(), visitId, { status: "confirmed", agent: agent.trim() || "Every Space field team" });
  refresh();
  revalidatePath("/dashboard");
  return r.error ? { error: r.error } : {};
}
