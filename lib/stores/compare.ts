"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CompareItem {
  id: string;
  slug: string;
  title: string;
  photo: string;
  price: number;
  intent: string;
  category: string;
}

interface CompareState {
  items: CompareItem[];
  open: boolean;
  toggle: (item: CompareItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  setOpen: (v: boolean) => void;
  has: (id: string) => boolean;
}

export const MAX_COMPARE = 4;

export const useCompare = create<CompareState>()(
  persist(
    (set, get) => ({
      items: [],
      open: false,
      toggle: (item) => {
        const exists = get().items.some((i) => i.id === item.id);
        if (exists) set({ items: get().items.filter((i) => i.id !== item.id) });
        else if (get().items.length < MAX_COMPARE) set({ items: [...get().items, item], open: true });
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
      has: (id) => get().items.some((i) => i.id === id),
    }),
    { name: "basera-compare", partialize: (s) => ({ items: s.items }) },
  ),
);
