"use client";

import { useTracking } from "@/lib/useTracking";

/**
 * Invisible component — mounted once in the (app) layout so every
 * authenticated route auto-pings telemetry while the driver is using
 * the app. Per-trip context (partner / tripId / step) is left null
 * here; the trip-detail page mounts its own contextual tracker.
 */
export default function Tracker() {
  useTracking();
  return null;
}
