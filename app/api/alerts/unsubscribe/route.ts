import { NextResponse, type NextRequest } from "next/server";
import { unsubscribeLead } from "@/lib/alerts";
import { verifyToken } from "@/lib/email/tokens";

/**
 * POST only, so link scanners can't unsubscribe people by prefetching.
 * Handles both RFC 8058 one-click (mail client "Unsubscribe" button) and the form on /alerts.
 */
export async function POST(req: NextRequest) {
  const id = verifyToken("unsubscribe", req.nextUrl.searchParams.get("t"));
  const lead = id ? await unsubscribeLead(id) : null;
  const fromForm = (req.headers.get("accept") ?? "").includes("text/html");
  if (fromForm) return NextResponse.redirect(new URL(`/alerts?s=${lead ? "unsubscribed" : "invalid"}`, req.url), 303);
  return new NextResponse(lead ? "Unsubscribed" : "Invalid link", { status: lead ? 200 : 400 });
}
