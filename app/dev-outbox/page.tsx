import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { emailConfigured, OUTBOX_DIR } from "@/lib/email/send";

export const metadata: Metadata = { title: "Dev outbox", robots: { index: false } };

interface Stored { id: string; at: string; to: string; subject: string; html: string; tag?: string }

/** Local only: emails "sent" without RESEND_API_KEY land here so the funnel can be demoed end to end. */
export default async function DevOutbox(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await props.searchParams;
  let mails: Stored[] = [];
  try {
    mails = fs.readdirSync(OUTBOX_DIR).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(OUTBOX_DIR, f), "utf8")) as Stored).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 50);
  } catch {}
  const current = mails.find((m) => m.id === sp.id) ?? mails[0];
  return (
    <main className="container-x grid flex-1 gap-6 pb-16 pt-28 lg:grid-cols-[320px_1fr]">
      <aside>
        <h1 className="text-2xl font-semibold">Dev outbox</h1>
        <p className="mt-1 text-sm text-muted">{emailConfigured() ? "RESEND_API_KEY is set — real emails are being sent; older local ones are shown here." : "No RESEND_API_KEY — emails are saved here instead of sent."}</p>
        <ul className="mt-4 space-y-1.5">
          {mails.map((m) => (
            <li key={m.id}>
              <a href={`/dev-outbox?id=${m.id}`} className={`block rounded-[10px] px-3 py-2 text-sm ${m.id === current?.id ? "bg-ink text-white" : "hover:bg-sand"}`}>
                <span className="block truncate font-medium">{m.subject}</span>
                <span className="block truncate text-xs opacity-70">{m.to} · {new Date(m.at).toLocaleString("en-IN")}</span>
              </a>
            </li>
          ))}
          {!mails.length && <li className="text-sm text-muted">Nothing yet. Request a rent estimate on /sell or an alert on /search.</li>}
        </ul>
      </aside>
      {current && <iframe title={current.subject} srcDoc={current.html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="h-[80vh] w-full rounded-[16px] border border-line bg-white" />}
    </main>
  );
}
