"use client";

import { Columns3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/lib/hooks";
import { useCompare, type CompareItem } from "@/lib/stores/compare";

export function CompareButton({ item }: { item: CompareItem }) {
  const { items, toggle } = useCompare();
  const mounted = useMounted();
  const on = mounted && items.some((i) => i.id === item.id);
  return (
    <Button variant={on ? "primary" : "outline"} size="sm" onClick={() => toggle(item)}>
      <Columns3 className="h-4 w-4" /> {on ? "Added to compare" : "Compare"}
    </Button>
  );
}
