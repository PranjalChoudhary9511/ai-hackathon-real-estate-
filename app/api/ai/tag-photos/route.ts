import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { CLAUDE_MODEL, FALLBACK_BETA, claude } from "@/lib/ai";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getEditable } from "@/lib/data/seller";
import { readLocalUpload } from "@/lib/storage";
import type { PropertyMedia } from "@/lib/types";

export const maxDuration = 60;

const ROOMS = ["Living room", "Bedroom", "Kitchen", "Bathroom", "Balcony", "Dining", "Exterior", "Building", "Workspace", "Meeting room", "Other"] as const;

const SCHEMA = {
  type: "object",
  properties: {
    room: { type: "string", enum: [...ROOMS] },
    confidence: { type: "number" },
    features: { type: "array", items: { type: "string" } },
    quality_score: { type: "integer" },
    issues: { type: "array", items: { type: "string" } },
  },
  required: ["room", "confidence", "features", "quality_score", "issues"],
  additionalProperties: false,
};

const PROMPT = `You are tagging photos for an Indian (Bangalore) property listing so buyers see an honest, well-organised gallery.
Classify which room or area this photo shows, list up to 5 notable visible features (e.g. "modular kitchen", "east-facing window", "wardrobe", "Indian-style toilet", "visible seepage"),
rate photo quality 0-100 for a listing (lighting, framing, sharpness, clutter), and list concrete issues a seller can fix (e.g. "too dark - shoot in daylight", "tilted horizon", "clutter on counters", "photo looks like a stock image or render").
Confidence is 0-1. Be honest; never invent features you cannot see.`;

type Tag = { room: (typeof ROOMS)[number]; confidence: number; features: string[]; quality_score: number; issues: string[] };

type ImageMediaType = Anthropic.Beta.BetaBase64ImageSource["media_type"];

function heuristic(m: PropertyMedia, i: number): Tag {
  const u = m.url.toLowerCase();
  const kw: [RegExp, Tag["room"]][] = [
    [/kitchen/, "Kitchen"], [/bath|toilet|wash/, "Bathroom"], [/bed/, "Bedroom"], [/living|hall|lounge/, "Living room"],
    [/balcon|terrace/, "Balcony"], [/dining/, "Dining"], [/office|desk|work/, "Workspace"], [/meet|conf/, "Meeting room"], [/exterior|facade|building/, "Exterior"],
  ];
  const hit = kw.find(([re]) => re.test(u))?.[1];
  const cycle: Tag["room"][] = ["Living room", "Bedroom", "Kitchen", "Bathroom", "Balcony"];
  return { room: hit ?? cycle[i % cycle.length]!, confidence: hit ? 0.7 : 0.4, features: [], quality_score: 75, issues: hit ? [] : ["Room guessed from upload order — confirm it"] };
}

async function imageBlock(url: string): Promise<Anthropic.Beta.BetaImageBlockParam | null> {
  if (url.startsWith("/api/uploads/")) {
    const buf = readLocalUpload(url.replace("/api/uploads/", "").split("/"));
    if (!buf) return null;
    const ext = url.split(".").pop()?.toLowerCase();
    const media_type: ImageMediaType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
    return { type: "image", source: { type: "base64", media_type, data: buf.toString("base64") } };
  }
  if (/^https:\/\//.test(url)) return { type: "image", source: { type: "url", url } };
  return null;
}

async function tagWithClaude(client: Anthropic, url: string): Promise<Tag | null> {
  const img = await imageBlock(url);
  if (!img) return null;
  try {
    const res = await client.beta.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: [img, { type: "text", text: PROMPT }] }],
    });
    if (res.stop_reason === "refusal") return null;
    const text = res.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text;
    if (!text) return null;
    const parsed = JSON.parse(text) as Tag;
    if (!ROOMS.includes(parsed.room)) return null;
    return {
      room: parsed.room,
      confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0)),
      features: (parsed.features ?? []).slice(0, 6).map(String),
      quality_score: Math.max(0, Math.min(100, Math.round(Number(parsed.quality_score) || 0))),
      issues: (parsed.issues ?? []).slice(0, 5).map(String),
    };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error(`tag-photos: Claude API ${e.status}`);
    else console.error("tag-photos: could not parse Claude output");
    return null;
  }
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { propertyId?: string; mediaIds?: string[] };
  if (!body.propertyId) return NextResponse.json({ error: "propertyId required" }, { status: 400 });
  const p = await getEditable(user, body.propertyId);
  if (!p) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  let media = (await db.select("property_media", { eq: { property_id: p.id, kind: "photo" }, order: { col: "sort" } })) as PropertyMedia[];
  if (body.mediaIds?.length) media = media.filter((m) => body.mediaIds!.includes(m.id));
  media = media.slice(0, 20);

  const client = claude();
  const results = await Promise.all(
    media.map(async (m, i) => {
      const ai = client ? await tagWithClaude(client, m.url) : null;
      const tag = ai ?? heuristic(m, i);
      const source = ai ? "claude" : "heuristic";
      await db.update("property_media", { id: m.id }, {
        room: tag.room,
        ai_tags: { room: tag.room, confidence: tag.confidence, features: tag.features, source } as PropertyMedia["ai_tags"],
        quality: { score: tag.quality_score, issues: tag.issues },
      });
      return { id: m.id, ...tag, source };
    }),
  );

  const home = !["office", "coworking", "retail"].includes(p.category);
  const need: Tag["room"][] = home ? ["Living room", "Kitchen", "Bedroom", "Bathroom"] : ["Workspace", "Meeting room"];
  const all = (await db.select("property_media", { eq: { property_id: p.id, kind: "photo" } })).map((m) => m.ai_tags?.room ?? m.room);
  const missing = need.filter((r) => !all.includes(r)).map((r) => `No ${r.toLowerCase()} photo yet`);

  return NextResponse.json({ results, missing, ai: !!client });
}
