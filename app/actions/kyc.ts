"use server";

import { revalidatePath } from "next/cache";
import { addRole, getUser } from "@/lib/auth";
import { db, newId, nowIso } from "@/lib/db";
import { isValidAadhaar, maskPan, PAN_RE, SANDBOX_OTP } from "@/lib/kyc/verhoeff";
import { uploadFile } from "@/lib/storage";

export type KycResult = { error?: string; status?: "verified" | "pending"; refId?: string; nameMatch?: boolean };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/**
 * Sandbox KYC. Validates Aadhaar (Verhoeff), PAN format and the sandbox OTP, stores the ownership document privately,
 * and keeps ONLY the last 4 Aadhaar digits + masked PAN + a reference id. The full Aadhaar is never persisted or logged.
 */
export async function submitKycAction(fd: FormData): Promise<KycResult> {
  const user = await getUser();
  if (!user) return { error: "Please log in again." };

  const aadhaar = String(fd.get("aadhaar") ?? "").replace(/\s+/g, "");
  const pan = String(fd.get("pan") ?? "").trim().toUpperCase();
  const otp = String(fd.get("otp") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const docType = String(fd.get("doc_type") ?? "e-Khata");
  const docOwner = String(fd.get("doc_owner") ?? "").trim();
  const consent = fd.get("consent") === "on" || fd.get("consent") === "true";

  if (!consent) return { error: "Please give DigiLocker consent to continue." };
  if (!name) return { error: "Enter your name exactly as on Aadhaar." };
  if (!isValidAadhaar(aadhaar)) return { error: "That Aadhaar number doesn't pass the checksum. Check the digits (sandbox: 9999 9999 0019)." };
  if (pan && !PAN_RE.test(pan)) return { error: "PAN should look like ABCDE1234F." };
  if (otp !== SANDBOX_OTP) return { error: "Incorrect OTP. In the sandbox, use 123456." };

  let docUrl: string | null = null;
  const file = fd.get("doc");
  if (file instanceof File && file.size > 0) {
    try {
      docUrl = await uploadFile(file, { bucket: "kyc-docs", folder: user.id });
    } catch (e) {
      return { error: (e as Error).message };
    }
  }

  // Simulated name match: owner name on the document vs. Aadhaar name (first + last token overlap).
  const a = norm(name);
  const b = norm(docOwner || name);
  const nameMatch = !!docUrl && (a === b || a.includes(b) || b.includes(a) || name.split(/\s+/).some((t) => t.length > 2 && b.includes(norm(t))));
  const status = nameMatch ? "verified" : "pending";
  const refId = `DL-SBX-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  await db.remove("kyc_verifications", { user_id: user.id, status: "pending" });
  await db.insert("kyc_verifications", {
    id: newId(), user_id: user.id, method: "digilocker_sandbox", full_name: name, aadhaar_last4: aadhaar.slice(-4),
    pan_masked: pan ? maskPan(pan) : null, ref_id: refId, doc_type: docUrl ? docType : null, doc_url: docUrl, doc_name_match: nameMatch,
    status, verified_at: status === "verified" ? nowIso() : null, created_at: nowIso(),
  });
  await db.update("profiles", { id: user.id }, { kyc_status: status });
  await addRole(user.id, "seller");
  revalidatePath("/", "layout");
  return { status, refId, nameMatch };
}
