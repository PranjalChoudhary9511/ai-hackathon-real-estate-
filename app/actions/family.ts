"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { LOCALITIES } from "@/data/localities";
import { getUser } from "@/lib/auth";
import { removeFamilyMember, upsertFamilyMember } from "@/lib/data/people";

const Member = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(40),
  relation: z.string().trim().min(1).max(30),
  age: z.number().int().min(0).max(110).nullable(),
  avatar_color: z.string().regex(/^#[0-9a-f]{6}$/i),
  commute_label: z.string().max(60).optional(),
  commute_locality: z.string().nullable().optional(),
  min_bedrooms: z.number().int().min(0).max(6).optional(),
  accessibility: z.boolean().optional(),
  schools_nearby: z.boolean().optional(),
  hospital_nearby: z.boolean().optional(),
  veg_kitchen: z.boolean().optional(),
  pets: z.boolean().optional(),
  quiet: z.boolean().optional(),
  gym: z.boolean().optional(),
  budget_share: z.number().int().min(0).max(1_000_000).optional(),
});
export type MemberInput = z.infer<typeof Member>;

export async function saveFamilyMemberAction(input: MemberInput) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const parsed = Member.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid member." };
  const m = parsed.data;
  const loc = m.commute_locality ? LOCALITIES.find((l) => l.slug === m.commute_locality) : null;
  const res = await upsertFamilyMember(u, {
    id: m.id,
    name: m.name,
    relation: m.relation,
    age: m.age,
    avatar_color: m.avatar_color,
    traits: {},
    needs: {
      commute_to: loc ? { label: `${m.commute_label?.trim() || "Work"} · ${loc.name}`, lat: loc.lat, lng: loc.lng } : null,
      min_bedrooms: m.min_bedrooms,
      accessibility: m.accessibility,
      schools_nearby: m.schools_nearby,
      hospital_nearby: m.hospital_nearby,
      veg_kitchen: m.veg_kitchen,
      pets: m.pets,
      quiet: m.quiet,
      gym: m.gym,
      budget_share: m.budget_share,
    },
  });
  revalidatePath("/dashboard/family");
  return res;
}

export async function deleteFamilyMemberAction(id: string) {
  const u = await getUser();
  if (!u) return { error: "Please log in." };
  const res = await removeFamilyMember(u, id);
  revalidatePath("/dashboard/family");
  return res;
}
