"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { toggleFavorite } from "@/lib/data/properties";

export async function toggleFavoriteAction(propertyId: string): Promise<{ saved?: boolean; needsLogin?: boolean }> {
  const u = await getUser();
  if (!u) return { needsLogin: true };
  const saved = await toggleFavorite(u.id, propertyId);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/saved");
  return { saved };
}
