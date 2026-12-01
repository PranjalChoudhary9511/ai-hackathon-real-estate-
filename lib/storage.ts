import "server-only";
import fs from "node:fs";
import path from "node:path";
import { supabaseReady } from "@/lib/db";
import { adminClient } from "@/lib/db/supabase-driver";

const LOCAL_DIR = path.join(process.cwd(), ".data", "uploads");
const ALLOWED = /^(image\/(jpeg|png|webp|gif|heic)|video\/(mp4|quicktime|webm)|application\/pdf)$/;
const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Store an uploaded file and return a public URL.
 * Supabase Storage when configured; otherwise .data/uploads served by /api/uploads/[...path].
 */
export async function uploadFile(file: File, opts: { bucket?: "property-media" | "avatars" | "kyc-docs"; folder: string }) {
  if (!ALLOWED.test(file.type)) throw new Error(`Unsupported file type: ${file.type || "unknown"}`);
  if (file.size > MAX_BYTES) throw new Error("File is larger than 20 MB.");
  const bucket = opts.bucket ?? "property-media";
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const key = `${opts.folder.replace(/[^a-zA-Z0-9/_-]/g, "")}/${crypto.randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (await supabaseReady()) {
    const sb = adminClient();
    let { error } = await sb.storage.from(bucket).upload(key, bytes, { contentType: file.type, upsert: false });
    if (error && /bucket not found/i.test(error.message)) {
      // First upload on a fresh project: create the bucket ourselves, then retry once.
      await sb.storage.createBucket(bucket, { public: bucket !== "kyc-docs" }).catch(() => undefined);
      ({ error } = await sb.storage.from(bucket).upload(key, bytes, { contentType: file.type, upsert: false }));
    }
    if (error) throw new Error(error.message);
    if (bucket === "kyc-docs") return `supabase://${bucket}/${key}`; // private; never exposed publicly
    return sb.storage.from(bucket).getPublicUrl(key).data.publicUrl;
  }

  const dest = path.join(LOCAL_DIR, bucket, key);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, bytes);
  if (bucket === "kyc-docs") return `local://${bucket}/${key}`;
  return `/api/uploads/${bucket}/${key}`;
}

export function readLocalUpload(parts: string[]) {
  const safe = path.normalize(parts.join("/")).replace(/^(\.\.(\/|\\|$))+/, "");
  if (safe.startsWith("kyc-docs")) return null; // private
  const file = path.join(LOCAL_DIR, safe);
  if (!file.startsWith(LOCAL_DIR) || !fs.existsSync(file)) return null;
  return fs.readFileSync(file);
}
