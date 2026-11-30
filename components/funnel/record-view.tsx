"use client";

import { useEffect } from "react";
import { useFunnel, type FunnelItem } from "@/lib/stores/funnel";

/** Remembers this listing for "Pick up where you left off" and for alert context. */
export function RecordView({ item }: { item: FunnelItem }) {
  useEffect(() => {
    useFunnel.getState().pushRecent(item);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per listing
  }, [item.id]);
  return null;
}
