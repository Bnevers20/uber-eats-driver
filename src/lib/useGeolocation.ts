"use client";

import { useEffect, useState } from "react";

export type GeoState =
  | { status: "loading"; coords: null;             error: null }
  | { status: "ok";      coords: [number, number]; error: null }
  | { status: "denied";  coords: null;             error: string }
  | { status: "unavail"; coords: null;             error: string };

/**
 * One-shot getCurrentPosition + watchPosition wrapper. Surfaces a
 * coarse fix fast, then keeps the coords live as the driver moves so
 * the offer labels can re-tag with the right city if they cross a
 * boundary on a long shift.
 */
export function useGeolocation(): GeoState {
  const [state, setState] = useState<GeoState>({ status: "loading", coords: null, error: null });

  useEffect(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setState({ status: "unavail", coords: null, error: "Geolocation API not available." });
      return;
    }

    let cancelled = false;
    const ok = (pos: GeolocationPosition) => {
      if (cancelled) return;
      setState({
        status: "ok",
        coords: [pos.coords.latitude, pos.coords.longitude],
        error:  null,
      });
    };
    const fail = (err: GeolocationPositionError) => {
      if (cancelled) return;
      const msg = err.code === err.PERMISSION_DENIED
        ? "Location permission denied."
        : err.message || "Couldn't get location.";
      setState({ status: "denied", coords: null, error: msg });
    };

    navigator.geolocation.getCurrentPosition(ok, fail, {
      enableHighAccuracy: false,
      maximumAge:         60_000,
      timeout:            10_000,
    });
    const watchId = navigator.geolocation.watchPosition(ok, fail, {
      enableHighAccuracy: false,
      maximumAge:         30_000,
      timeout:            15_000,
    });

    return () => {
      cancelled = true;
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  return state;
}
