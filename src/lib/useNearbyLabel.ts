"use client";

import { useEffect, useState } from "react";
import { useGeolocation } from "./useGeolocation";

interface NearbyLabel {
  status: "loading" | "ok" | "denied" | "unavail";
  /** "City, ST" once resolved, e.g. "Macomb, MI". null while loading or
   *  if the user blocks location / reverse geocode fails. */
  city:   string | null;
  /** Raw coords so callers can compute distances per store. */
  coords: [number, number] | null;
}

const CACHE_KEY = "spark-nearby-label";
const CACHE_TTL_MS = 60 * 60_000; // 1h — cities don't change minute-to-minute

interface CacheRow {
  lat: number;
  lng: number;
  city: string;
  at: number;
}

function readCache(): CacheRow | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as CacheRow;
    if (Date.now() - c.at > CACHE_TTL_MS) return null;
    return c;
  } catch { return null; }
}
function writeCache(row: CacheRow) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(row)); } catch {}
}

/**
 * Reverse-geocodes the driver's current coords to a "City, ST" label
 * via the public OpenStreetMap Nominatim API. Free, no key, polite
 * rate limit — we cache the result in localStorage for an hour so we
 * don't hammer them on every page navigation.
 *
 * Use this on the home / trip list to label offers with the driver's
 * real city ("Sally Beauty - Macomb, MI") instead of a hard-coded
 * "Fairfield" demo address.
 */
export function useNearbyLabel(): NearbyLabel {
  const geo = useGeolocation();
  const [city, setCity] = useState<string | null>(null);

  useEffect(() => {
    if (geo.status !== "ok" || !geo.coords) return;
    const [lat, lng] = geo.coords;

    // Cache hit if within ~0.5 mi of last lookup
    const cached = readCache();
    if (
      cached &&
      Math.abs(cached.lat - lat) < 0.01 &&
      Math.abs(cached.lng - lng) < 0.01
    ) {
      setCity(cached.city);
      return;
    }

    let alive = true;
    (async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10&addressdetails=1`;
        const res = await fetch(url, {
          headers: { "Accept-Language": "en" },
          // Nominatim's usage policy asks for a UA; the browser's
          // default UA satisfies that on the public anonymous tier.
        });
        if (!res.ok) return;
        const j = await res.json() as { address?: Record<string, string> };
        const a = j.address ?? {};
        const place =
          a.city || a.town || a.village || a.hamlet || a.county || null;
        const state = a.state_code || a.state || null;
        const label =
          place && state ? `${place}, ${stateAbbr(state)}` :
          place           ? place :
          state           ? state : null;
        if (alive && label) {
          setCity(label);
          writeCache({ lat, lng, city: label, at: Date.now() });
        }
      } catch {
        // swallow — UI just falls back to no-city
      }
    })();
    return () => { alive = false; };
  }, [geo.status, geo.coords]);

  return {
    status: geo.status,
    city,
    coords: geo.coords,
  };
}

/** Nominatim returns full state names ("Michigan"); abbreviate to
 *  match the conventional US store-label format. */
function stateAbbr(s: string): string {
  const m: Record<string, string> = {
    Alabama:"AL", Alaska:"AK", Arizona:"AZ", Arkansas:"AR", California:"CA",
    Colorado:"CO", Connecticut:"CT", Delaware:"DE", Florida:"FL", Georgia:"GA",
    Hawaii:"HI", Idaho:"ID", Illinois:"IL", Indiana:"IN", Iowa:"IA",
    Kansas:"KS", Kentucky:"KY", Louisiana:"LA", Maine:"ME", Maryland:"MD",
    Massachusetts:"MA", Michigan:"MI", Minnesota:"MN", Mississippi:"MS",
    Missouri:"MO", Montana:"MT", Nebraska:"NE", Nevada:"NV",
    "New Hampshire":"NH", "New Jersey":"NJ", "New Mexico":"NM", "New York":"NY",
    "North Carolina":"NC", "North Dakota":"ND", Ohio:"OH", Oklahoma:"OK",
    Oregon:"OR", Pennsylvania:"PA", "Rhode Island":"RI", "South Carolina":"SC",
    "South Dakota":"SD", Tennessee:"TN", Texas:"TX", Utah:"UT", Vermont:"VT",
    Virginia:"VA", Washington:"WA", "West Virginia":"WV", Wisconsin:"WI",
    Wyoming:"WY", "District of Columbia":"DC",
  };
  return m[s] ?? (s.length <= 3 ? s.toUpperCase() : s);
}
