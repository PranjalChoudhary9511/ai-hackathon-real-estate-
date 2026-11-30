import type { Metadata } from "next";
import { VisitList } from "@/components/dashboard/visit-list";
import { requireUser } from "@/lib/auth";
import { visitsForSeeker } from "@/lib/data/visits";

export const metadata: Metadata = { title: "Your visits" };

export default async function VisitsPage() {
  const user = await requireUser("/dashboard/visits");
  const rows = await visitsForSeeker(user.id);
  return (
    <div>
      <h2 className="display mb-6 text-4xl">Your visits</h2>
      <VisitList rows={rows} />
    </div>
  );
}
