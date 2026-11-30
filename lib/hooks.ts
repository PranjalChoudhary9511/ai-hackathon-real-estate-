"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** True after hydration (client), false during SSR — without a setState-in-effect. */
export function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}
