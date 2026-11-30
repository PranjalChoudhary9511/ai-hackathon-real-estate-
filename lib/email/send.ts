import "server-only";
import fs from "node:fs";
import path from "node:path";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** One-click unsubscribe URL (RFC 8058) — added as List-Unsubscribe headers. */
  unsubscribeUrl?: string;
  tag?: string;
}

export type SendResult = { ok: true; id: string; via: "resend" | "outbox" } | { ok: false; error: string };

export const OUTBOX_DIR = path.join(process.cwd(), ".data", "outbox");
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

/**
 * Sends through Resend when RESEND_API_KEY is set. Without a key (local dev / demo) the
 * message is written to .data/outbox so it can be previewed at /dev-outbox.
 */
export async function sendEmail(e: Email): Promise<SendResult> {
  const headers: Record<string, string> = {};
  if (e.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${e.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  if (emailConfigured()) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "Basera <onboarding@resend.dev>",
          to: [e.to],
          subject: e.subject,
          html: e.html,
          text: e.text,
          headers,
          tags: e.tag ? [{ name: "type", value: e.tag }] : undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok || !body.id) return { ok: false, error: body.message ?? `Resend ${res.status}` };
      return { ok: true, id: body.id, via: "resend" };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Email failed" };
    }
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    fs.mkdirSync(OUTBOX_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUTBOX_DIR, `${id}.json`), JSON.stringify({ id, at: new Date().toISOString(), ...e, headers }));
  } catch {
    /* read-only FS (serverless without a key) — log only */
  }
  console.info(`[email:outbox] → ${e.to} · ${e.subject}`);
  return { ok: true, id, via: "outbox" };
}
