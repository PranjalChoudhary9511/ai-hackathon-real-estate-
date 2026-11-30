import { getUser } from "@/lib/auth";
import { allVisits, icsFor } from "@/lib/data/visits";

export async function GET(_req: Request, ctx: RouteContext<"/api/visits/[id]/ics">) {
  const user = await getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const row = (await allVisits()).find((r) => r.visit.id === id);
  if (!row || (row.visit.seeker_id !== user.id && row.property.owner_id !== user.id && !user.roles.includes("admin"))) return new Response("Not found", { status: 404 });
  return new Response(icsFor(row), { headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="every-space-visit.ics"` } });
}
