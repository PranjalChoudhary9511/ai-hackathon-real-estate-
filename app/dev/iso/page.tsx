"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { SCENES3D, type Scene3DKey } from "@/components/landing/iso3d/scenes";

const Stage = dynamic(() => import("@/components/landing/iso3d/stage"), { ssr: false });

/** Dev-only calibration view for the 3D room dioramas: /dev/iso?scene=studio */
function Inner() {
  const sp = useSearchParams();
  const [hover, setHover] = useState(false);
  const scene = (sp.get("scene") ?? "studio") as Scene3DKey;
  return (
    <main className="min-h-screen bg-[#f7f6f3] pt-20">
      <div className="container-x">
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {Object.keys(SCENES3D).map((k) => (
            <a key={k} href={`/dev/iso?scene=${k}`} className={k === scene ? "font-semibold underline" : "text-muted"}>
              {k}
            </a>
          ))}
        </div>
        {sp.get("tex") && (
          <div className="mb-4 grid grid-cols-6 gap-2">
            {["laminate_floor_02", "laminate_floor_03", "wood_floor", "oak_wood_planks", "plank_flooring_02", "white_oak_veneer", "rectangular_parquet", "diagonal_parquet", "light_wood_floor", "wood_floor_deck", "oak_veneer_01", "grey_oak_veneer_01"].map((t) => (
              <figure key={t} className="text-[11px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://cdn.polyhaven.com/asset_img/thumbs/${t}.png?width=200&height=200`} alt={t} className="aspect-square w-full object-cover" />
                {t}
              </figure>
            ))}
          </div>
        )}
        <div className="mx-auto h-[720px] w-full max-w-[1000px] rounded-[16px] bg-white" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          <Stage key={scene} scene={scene} hover={hover} />
        </div>
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
