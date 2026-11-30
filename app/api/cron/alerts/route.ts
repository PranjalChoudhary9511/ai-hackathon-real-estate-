import { NextResponse, type NextRequest } from "next/server";
import { runDailyDigest } from "@/lib/alerts";

/** Daily alert digest. Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET` (see vercel.json). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const devOk = !secret && process.env.NODE_ENV !== "production";
  if (!devOk && req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("Unauthorized", { status: 401 });
  return NextResponse.json(await runDailyDigest());
}
