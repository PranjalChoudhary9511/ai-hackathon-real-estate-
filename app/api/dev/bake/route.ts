import fs from "node:fs";
import path from "node:path";

/** Dev-only: stores a path-traced room render produced by /dev/bake into public/renders/. */
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const { scene, dataUrl } = (await req.json()) as { scene?: string; dataUrl?: string };
  if (!scene || !/^[a-z_]+$/.test(scene) || !dataUrl?.startsWith("data:image/webp;base64,")) return new Response("Bad request", { status: 400 });
  const dir = path.join(process.cwd(), "public", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const buf = Buffer.from(dataUrl.slice("data:image/webp;base64,".length), "base64");
  fs.writeFileSync(path.join(dir, `${scene}.webp`), buf);
  return Response.json({ ok: true, bytes: buf.length });
}
