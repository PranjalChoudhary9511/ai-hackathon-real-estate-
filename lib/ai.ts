import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Claude model used across Every Space (profile chat, photo tagging). */
export const CLAUDE_MODEL = "claude-opus-5-5";

/** Server-side refusal fallback (routes declines to a fallback model automatically). */
export const FALLBACK_BETA = "server-side-fallback-2026-07-01" as const;

let client: Anthropic | null = null;

/** Returns a Claude client, or null when no ANTHROPIC_API_KEY is configured (callers then use scripted fallbacks). */
export function claude(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  client ??= new Anthropic();
  return client;
}

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;
