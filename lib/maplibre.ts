"use client";

import * as maplibregl from "maplibre-gl";

/**
 * MapLibre v6 loads its worker from a sibling file that Turbopack doesn't emit.
 * We ship the worker in /public/maplibre (copied by the postinstall script) and point MapLibre at it.
 * Import this module (side effect) before rendering any map.
 */
let done = false;
export function ensureMaplibreWorker() {
  if (done || typeof window === "undefined") return;
  maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
  done = true;
}
ensureMaplibreWorker();

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
export const MAP_STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
export { maplibregl };
export default maplibregl;
