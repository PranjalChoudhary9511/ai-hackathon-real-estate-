import { NextResponse, type NextRequest } from "next/server";
import { confirmLead, searchParamsOf } from "@/lib/alerts";
import { verifyToken } from "@/lib/email/tokens";

/** Double opt-in link from the confirmation email. */
export async function GET(req: NextRequest) {
  const id = verifyToken("confirm", req.nextUrl.searchParams.get("t"));
  const lead = id ? await confirmLead(id) : null;
  if (!lead) return NextResponse.redirect(new URL("/alerts?s=invalid", req.url));
  const q = new URLSearchParams(searchParamsOf(lead));
  q.set("alert", "on");
  return NextResponse.redirect(new URL(`/alerts?s=confirmed&next=${encodeURIComponent(`/search?${q.toString()}`)}`, req.url));
}
