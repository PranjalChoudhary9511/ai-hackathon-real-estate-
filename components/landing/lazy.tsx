"use client";

import dynamic from "next/dynamic";

export const NeighborhoodTeaserLazy = dynamic(() => import("./neighborhood-teaser"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-sand" />,
});
