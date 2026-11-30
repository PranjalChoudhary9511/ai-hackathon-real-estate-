"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { updateVisit } from "@/lib/data/visits";
import {
  addMedia,
  addPanorama,
  applySampleTour,
  createDraft,
  deleteScene,
  getEditable,
  mediaAction,
  replaceSlots,
  saveFloorPlan,
  saveMetrics,
  setListingStatus,
  submitForReview,
  updateProperty,
} from "@/lib/data/seller";
import { uploadFile } from "@/lib/storage";
import type { Property, PropertyMetric, VisitSlot, VisitStatus } from "@/lib/types";

type R = { error?: string; ok?: boolean };

async function seller() {
  const u = await getUser();
  if (!u) throw new Error("Please log in again.");
  return u;
}

function touch(id?: string) {
  revalidatePath("/seller");
  if (id) revalidatePath(`/sell/new/${id}`, "layout");
}

export async function startListingAction() {
  const u = await getUser();
  if (!u) redirect("/login?mode=signup&role=seller&next=/sell/new");
  if (u.kyc_status !== "verified" && !u.roles.includes("admin")) redirect("/sell/verify");
  const p = await createDraft(u);
  redirect(`/sell/new/${p.id}/1`);
}

const PROPERTY_FIELDS = [
  "intent", "category", "locality_id", "address", "lat", "lng", "price", "deposit_months", "maintenance", "area_sqft", "bhk", "bathrooms",
  "balconies", "floor", "total_floors", "furnishing", "facing", "age_years", "available_from", "tenant_pref", "seats", "rera_id", "khata",
  "title", "description", "highlights", "is_new_project", "wizard_step",
] as const;

export async function saveStepAction(id: string, patch: Partial<Property>): Promise<R & { slug?: string }> {
  try {
    const u = await seller();
    const clean: Partial<Property> = {};
    for (const k of PROPERTY_FIELDS) if (k in patch) (clean as Record<string, unknown>)[k] = (patch as Record<string, unknown>)[k];
    const r = await updateProperty(u, id, clean);
    if (r.error) return { error: r.error };
    touch(id);
    return { ok: true, slug: r.property?.slug };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function saveMetricsAction(id: string, values: Record<string, PropertyMetric["value"]>): Promise<R> {
  const u = await seller();
  const r = await saveMetrics(u, id, values);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function uploadMediaAction(id: string, fd: FormData): Promise<R & { ids?: string[] }> {
  try {
    const u = await seller();
    if (!(await getEditable(u, id))) return { error: "Not allowed." };
    const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return { error: "Choose at least one photo." };
    const urls = await Promise.all(files.map((f) => uploadFile(f, { folder: `${u.id}/${id}` })));
    const r = await addMedia(u, id, urls.map((url) => ({ url, kind: "photo" as const })));
    touch(id);
    return r.error ? { error: r.error } : { ok: true, ids: r.media!.map((m) => m.id) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function addPhotoUrlAction(id: string, url: string): Promise<R & { ids?: string[] }> {
  const u = await seller();
  if (!/^https:\/\/images\.unsplash\.com\//.test(url)) return { error: "Only sample library photos can be added by URL." };
  const r = await addMedia(u, id, [{ url, kind: "photo" }]);
  touch(id);
  return r.error ? { error: r.error } : { ok: true, ids: r.media!.map((m) => m.id) };
}

export async function mediaActionAction(id: string, mediaId: string, action: "delete" | "cover" | "representative" | "up" | "down"): Promise<R> {
  const u = await seller();
  const r = await mediaAction(u, id, mediaId, action);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function sampleTourAction(id: string, template?: string): Promise<R> {
  const u = await seller();
  const r = await applySampleTour(u, id, template);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function uploadPanoAction(id: string, fd: FormData): Promise<R> {
  try {
    const u = await seller();
    if (!(await getEditable(u, id))) return { error: "Not allowed." };
    const f = fd.get("file");
    if (!(f instanceof File) || !f.size) return { error: "Choose a 360° photo." };
    const url = await uploadFile(f, { folder: `${u.id}/${id}/pano` });
    const r = await addPanorama(u, id, url, String(fd.get("room") ?? ""));
    touch(id);
    return r.error ? { error: r.error } : { ok: true };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function deleteSceneAction(id: string, sceneId: string): Promise<R> {
  const u = await seller();
  const r = await deleteScene(u, id, sceneId);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function saveFloorPlanAction(id: string, template: string, names: Record<string, string>): Promise<R> {
  const u = await seller();
  const r = await saveFloorPlan(u, id, template, names);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function saveSlotsAction(id: string, slots: Omit<VisitSlot, "id" | "property_id">[]): Promise<R> {
  const u = await seller();
  const r = await replaceSlots(u, id, slots);
  touch(id);
  return r.error ? { error: r.error } : { ok: true };
}

export async function submitListingAction(id: string): Promise<R> {
  const u = await seller();
  const r = await submitForReview(u, id);
  touch(id);
  revalidatePath("/admin");
  return r.error ? { error: r.error } : { ok: true };
}

export async function listingStatusAction(id: string, action: "rented" | "sold" | "archived" | "relist" | "reconfirm" | "delete"): Promise<R> {
  const u = await seller();
  const r = await setListingStatus(u, id, action);
  touch();
  revalidatePath("/search");
  return r.error ? { error: r.error } : { ok: true };
}

export async function ownerVisitAction(visitId: string, status: VisitStatus, startsAt?: string): Promise<R> {
  const u = await seller();
  const r = await updateVisit(u, visitId, { status, startsAt });
  revalidatePath("/seller");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/visits");
  return r.error ? { error: r.error } : { ok: true };
}
