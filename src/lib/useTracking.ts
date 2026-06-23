"use client";

import { useEffect, useRef } from "react";
import { useGeolocation } from "./useGeolocation";
import { useNearbyLabel } from "./useNearbyLabel";
import { getSessionId } from "./sessionId";
import { useDriverProfile } from "./driverProfile";

/**
 * Fire-and-forget telemetry. Posts a single ping to /api/track each
 * time coords are fresh, throttled to once per minute per device, so
 * the admin dashboard sees roughly real-time activity without flooding
 * Upstash on every render.
 *
 * Mount once at the app root. Silent on failure — never blocks UI.
 *
 * Caller passes optional `partner` / `tripId` / `step` so when the
 * shopper is on a trip the ping carries the partner store + step, and
 * the admin map can label them as "shopping at Home Depot · step 2".
 */
const MIN_GAP_MS = 60_000;

interface TripContext {
  partner?: string | null;
  tripId?:  string | null;
  step?:    number | null;
}

export function useTracking(ctx?: TripContext) {
  const geo    = useGeolocation();
  const nearby = useNearbyLabel();
  const { profile } = useDriverProfile();
  const lastSentAt = useRef(0);

  useEffect(() => {
    if (geo.status !== "ok" || !geo.coords) return;
    const now = Date.now();
    if (now - lastSentAt.current < MIN_GAP_MS) return;
    lastSentAt.current = now;
    const body = {
      sessionId:  getSessionId(),
      coords:     geo.coords,
      city:       nearby.city,
      partner:    ctx?.partner  ?? null,
      tripId:     ctx?.tripId   ?? null,
      step:       ctx?.step     ?? null,
      driverName: profile.username ?? null,
    };
    // Use sendBeacon when available so the ping survives page unload.
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(body)], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
      return;
    }
    void fetch("/api/track", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(body),
      keepalive: true,
    }).catch(() => {});
  }, [geo.status, geo.coords, nearby.city, ctx?.partner, ctx?.tripId, ctx?.step, profile.username]);
}
