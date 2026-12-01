"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { saveLifestyle } from "@/lib/data/people";
import type { FormState } from "@/lib/profile/schema";

const FormSchema = z.object({
  traits: z.record(z.string(), z.unknown()),
  dealbreakers: z.record(z.string(), z.unknown()),
  budget_min: z.number().min(0).max(1_000_000),
  budget_max: z.number().min(0).max(1_000_000),
  preferred_localities: z.array(z.string()).max(10),
  move_in_date: z.string().nullable(),
  looking_for_flatmate: z.boolean(),
  women_only: z.boolean(),
  bio: z.string().max(400),
  photos: z.array(z.string().max(500)).max(6),
  commute_locality: z.string().nullable(),
});

export async function uploadProfilePhotoAction(fd: FormData): Promise<{ url?: string; error?: string }> {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a photo." };
  if (!file.type.startsWith("image/")) return { error: "Photos only, please." };
  if (file.size > 5 * 1024 * 1024) return { error: "Please choose an image under 5 MB." };
  try {
    const { uploadFile } = await import("@/lib/storage");
    return { url: await uploadFile(file, { bucket: "avatars", folder: u.id }) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
}

export async function saveProfileAction(form: FormState) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const parsed = FormSchema.safeParse(form);
  if (!parsed.success) return { error: "Some fields look invalid." };
  // Never persist caste/religion even if a client sends it.
  const traits = { ...(parsed.data.traits as FormState["traits"]) };
  delete (traits as Record<string, unknown>).caste;
  delete (traits as Record<string, unknown>).religion;
  const row = await saveLifestyle(u, { ...(parsed.data as FormState), traits });
  revalidatePath("/flatmates");
  revalidatePath("/dashboard");
  return { completeness: row.completeness, savedAt: row.updated_at };
}
