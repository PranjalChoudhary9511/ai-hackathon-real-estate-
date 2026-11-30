"use client";

import "@/lib/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import Map, { Marker, NavigationControl, type MapRef } from "react-map-gl/maplibre";
import { MAP_STYLE } from "@/lib/maplibre";

export default function PinMap({ lat, lng, onChange }: { lat: number; lng: number; onChange: (p: { lat: number; lng: number }) => void }) {
  const ref = useRef<MapRef>(null);
  useEffect(() => {
    ref.current?.flyTo({ center: [lng, lat], zoom: Math.max(ref.current.getZoom(), 14), duration: 800 });
  }, [lat, lng]);
  return (
    <Map
      ref={ref}
      initialViewState={{ latitude: lat, longitude: lng, zoom: 14.5 }}
      mapStyle={MAP_STYLE}
      style={{ width: "100%", height: "100%" }}
      onClick={(e) => onChange({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
      attributionControl={{ compact: true }}
    >
      <NavigationControl position="top-right" showCompass={false} />
      <Marker latitude={lat} longitude={lng} anchor="bottom" draggable onDragEnd={(e) => onChange({ lat: e.lngLat.lat, lng: e.lngLat.lng })}>
        <div className="flex flex-col items-center">
          <span className="mb-1 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white shadow">Drag to your gate</span>
          <MapPin className="h-9 w-9 fill-terra text-white drop-shadow" />
        </div>
      </Marker>
    </Map>
  );
}
