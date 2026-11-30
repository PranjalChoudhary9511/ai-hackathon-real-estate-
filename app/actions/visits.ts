"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { createVisit, updateVisit } from "@/lib/data/visits";
import type { VisitStatus } from "@/lib/types";

export async function bookVisitAction(input: { propertyId: string; startsAt: string; mode: "in_person" | "video"; partySize: number; notes: string }) {
  const user = await getUser();
  if (!user) return { needsLogin: true as const };
  const res = await createVisit(user, input);
  if ("error" in res) return { error: res.error };
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/visits");
  revalidatePath("/seller");
  return { visitId: res.visit.id };
}

export async function updateVisitAction(visitId: string, status: VisitStatus, startsAt?: string, agent?: string) {
  const user = await getUser();
  if (!user) return { error: "Please log in." };
  const res = await updateVisit(user, visitId, { status, startsAt, agent });
  if ("error" in res) return { error: res.error };
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/visits");
  revalidatePath("/seller");
  revalidatePath("/admin");
  return { ok: true };
}
