"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from "react-leaflet";
import { STORES } from "@/lib/storeConfig";

interface Ping {
  sessionId:  string;
  coords:     [number, number];
  city:       string | null;
  partner:    string | null;
  tripId:     string | null;
  step:       number | null;
  driverName: string | null;
  ts:         number;
}

interface Props {
  pings: Ping[];
}

export default function TrackingMap({ pings }: Props) {
  const center = useMemo<[number, number]>(() => {
    if (pings.length === 0) return [42.3314, -83.0458]; // Detroit fallback
    const avgLat = pings.reduce((s, p) => s + p.coords[0], 0) / pings.length;
    const avgLng = pings.reduce((s, p) => s + p.coords[1], 0) / pings.length;
    return [avgLat, avgLng];
  }, [pings]);

  return (
    <div className="h-[60vh] w-full">
      <MapContainer
        center={center}
        zoom={pings.length > 0 ? 11 : 8}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Refit pings={pings} />
        {pings.map((p) => {
          const cfg = p.partner
            ? (STORES as Record<string, (typeof STORES)[keyof typeof STORES] | undefined>)[p.partner]
            : undefined;
          const color = cfg?.primary ?? "#0071CE";
          return (
            <CircleMarker
              key={p.sessionId}
              center={p.coords}
              radius={10}
              pathOptions={{ color: "#ffffff", weight: 2, fillColor: color, fillOpacity: 0.9 }}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
                <div className="text-xs">
                  <div className="font-bold text-gray-900">{p.driverName ?? p.sessionId}</div>
                  <div className="text-gray-600">
                    {cfg?.name ?? "Idle"}
                    {p.step !== null && ` · step ${p.step}`}
                  </div>
                  {p.city && <div className="text-gray-500">{p.city}</div>}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}

/** Re-fit the map bounds whenever the set of pings changes. */
function Refit({ pings }: { pings: Ping[] }) {
  const map = useMap();
  useEffect(() => {
    if (pings.length === 0) return;
    if (pings.length === 1) {
      map.setView(pings[0].coords, 13);
      return;
    }
    const lats = pings.map((p) => p.coords[0]);
    const lngs = pings.map((p) => p.coords[1]);
    map.fitBounds(
      [
        [Math.min(...lats), Math.min(...lngs)],
        [Math.max(...lats), Math.max(...lngs)],
      ],
      { padding: [40, 40] },
    );
  }, [pings, map]);
  return null;
}
