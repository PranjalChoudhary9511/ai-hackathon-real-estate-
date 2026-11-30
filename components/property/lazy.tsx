"use client";

import dynamic from "next/dynamic";

export const NeighborhoodSimLazy = dynamic(() => import("./neighborhood-sim"), {
  ssr: false,
  loading: () => <div className="aspect-[16/10] w-full animate-pulse rounded-[16px] bg-sand" />,
});
