"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type AccountResult = { ok?: boolean; error?: string };

/** Updates the signed-in person's own details (name, phone, photo). Email is the login and stays fixed. */
export async function updateAccountAction(input: { name: string; phone: string; avatar_url: string | null }): Promise<AccountResult> {
  const u = await getUser();
  if (!u) return { error: "Please log in again." };
  const name = input.name.trim().slice(0, 80);
  if (!name) return { error: "Your name can't be empty." };
  const phone = input.phone.replace(/[^\d+]/g, "").slice(0, 15) || null;
  if (phone && phone.replace(/\D/g, "").length < 10) return { error: "Enter a valid mobile number, or leave it blank." };
  const avatar = input.avatar_url && input.avatar_url.length < 600 ? input.avatar_url : u.avatar_url;
  await db.update("profiles", { id: u.id }, { full_name: name, phone, avatar_url: avatar });
  revalidatePath("/", "layout");
  return { ok: true };
}
