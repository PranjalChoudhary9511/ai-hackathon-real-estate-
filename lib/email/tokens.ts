import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Signed, purpose-bound tokens for email links (confirm / unsubscribe). No expiry: unsubscribe must always work. */
export type TokenPurpose = "confirm" | "unsubscribe";
const secret = () => process.env.AUTH_SECRET || "basera-local-dev-secret-change-me";
const mac = (purpose: TokenPurpose, id: string) => createHmac("sha256", secret()).update(`${purpose}:${id}`).digest("base64url").slice(0, 32);

export const signToken = (purpose: TokenPurpose, id: string) => `${id}.${mac(purpose, id)}`;

export function verifyToken(purpose: TokenPurpose, token: string | null | undefined): string | null {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i < 1) return null;
  const id = token.slice(0, i);
  const a = Buffer.from(token.slice(i + 1));
  const b = Buffer.from(mac(purpose, id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
