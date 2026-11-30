import { notFound } from "next/navigation";
import { BakeClient } from "./client";

/** Dev-only page that path-traces the landing-page room renders: /dev/bake?scene=studio&samples=320 */
export default async function BakePage(props: PageProps<"/dev/bake">) {
  if (process.env.NODE_ENV !== "development") notFound();
  const sp = await props.searchParams;
  return (
    <main className="min-h-screen bg-[#f7f6f3] px-6 pb-16 pt-24">
      <h1 className="display mb-4 text-4xl">Room renders</h1>
      <BakeClient scene={typeof sp.scene === "string" ? sp.scene : ""} samples={Number(sp.samples) || 320} />
    </main>
  );
}
