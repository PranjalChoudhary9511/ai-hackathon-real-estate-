import type { Metadata } from "next";
import { BellOff, BellRing, CircleAlert, MailX } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Email alerts", robots: { index: false } };

/** Landing page for email links: confirmed / unsubscribe (with a single button) / done / invalid. */
export default async function AlertsPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await props.searchParams;
  const s = typeof sp.s === "string" ? sp.s : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/search";

  const view =
    s === "confirmed"
      ? { icon: BellRing, tone: "bg-cubbon-50 text-cubbon", title: "Your alert is on", body: "We'll email you the day a verified home matching your search goes live. Every email has a one-click unsubscribe.", action: <ButtonLink href={next} variant="accent" size="lg">See what matches now</ButtonLink> }
      : s === "unsubscribed"
        ? { icon: BellOff, tone: "bg-sand text-ink-2", title: "You're unsubscribed", body: "You won't get any more emails from Basera at this address. If you change your mind, just set up a new alert.", action: <ButtonLink href="/search" variant="outline" size="lg">Back to homes</ButtonLink> }
        : t && !s
          ? {
              icon: MailX,
              tone: "bg-terra-50 text-terra",
              title: "Stop Basera emails?",
              body: "This unsubscribes this email address from all alerts and estimates.",
              action: (
                <form action={`/api/alerts/unsubscribe?t=${encodeURIComponent(t)}`} method="post">
                  <Button size="lg">Unsubscribe</Button>
                </form>
              ),
            }
          : { icon: CircleAlert, tone: "bg-sand text-ink-2", title: "That link didn't work", body: "It may be incomplete — try opening it straight from the email again.", action: <ButtonLink href="/" variant="outline" size="lg">Go to Basera</ButtonLink> };

  const Icon = view.icon;
  return (
    <main className="container-x flex flex-1 items-center justify-center pb-24 pt-32">
      <div className="max-w-md text-center">
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${view.tone}`}><Icon className="h-6 w-6" /></span>
        <h1 className="display mt-5 text-4xl">{view.title}</h1>
        <p className="mt-3 text-muted">{view.body}</p>
        <div className="mt-8 flex justify-center">{view.action}</div>
      </div>
    </main>
  );
}
