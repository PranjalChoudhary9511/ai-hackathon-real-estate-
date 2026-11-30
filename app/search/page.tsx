import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { getFavoriteIds, searchProperties, type SearchParams } from "@/lib/data/properties";
import { ensureInventory } from "@/lib/data/inventory";
import { LOCALITIES } from "@/data/localities";
import { SearchView } from "@/components/search/search-view";

const TITLES: Record<string, string> = { rent: "Homes for rent", buy: "Homes for sale", workspace: "Offices & coworking", coliving: "Co-living & PGs" };

export async function generateMetadata(props: PageProps<"/search">): Promise<Metadata> {
  const sp = await props.searchParams;
  const mode = typeof sp.mode === "string" ? sp.mode : "";
  const loc = typeof sp.loc === "string" ? LOCALITIES.find((l) => l.slug === sp.loc?.toString().split(",")[0])?.name : undefined;
  return { title: `${TITLES[mode] ?? "Properties"}${loc ? ` in ${loc}` : " in Bangalore"}` };
}

export default async function SearchPage(props: PageProps<"/search">) {
  const raw = await props.searchParams;
  const sp: SearchParams = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : v]));
  // Every sensible search shows at least a handful of verified homes (see lib/data/inventory.ts).
  await ensureInventory(sp);
  const [{ items, total }, user] = await Promise.all([searchProperties(sp), getUser()]);
  const saved = user ? await getFavoriteIds(user.id) : [];
  return (
    <main className="pt-16 md:pt-[72px]">
      <SearchView items={items} total={total} params={sp} savedIds={saved} heading={TITLES[sp.mode ?? ""] ?? "All properties"} />
    </main>
  );
}
