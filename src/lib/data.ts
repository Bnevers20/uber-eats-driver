"use client";

import { useEffect, useState } from "react";
import { getSupabase, isSupabaseConfigured } from "./supabase";
import { listMockTrips, MOCK_TRIPS, updateMockTrip, updateMockItem } from "./mock";
import type { Trip, TripItem } from "./types";

/**
 * Thin data layer. The UI keeps reading from the mock-store
 * (synchronous, friendly to React state) and the data layer keeps it
 * in sync with Supabase when the client is configured:
 *
 *   - `useLoadTrips()` runs once on mount: pulls real rows from
 *     Supabase and replaces the in-memory cache so the rest of the
 *     page reads "live" data without any other code changes.
 *   - `updateTripRemote()` + `updateItemRemote()` write through to
 *     Supabase on every mutation but stay fire-and-forget so the
 *     optimistic UI never blocks on the network.
 *
 * In mock mode (no env vars) the hook + write-throughs no-op and the
 * UI still demos against MOCK_TRIPS as before.
 */

// ── Reset the mock store to seed values ────────────────────────────
function resetMock(): void {
  // Re-import a fresh structuredClone so consumers calling listMockTrips
  // after we mutate see the latest snapshot.
  const seed = structuredClone(MOCK_TRIPS);
  // Mutate the existing array in place so module-level references stay valid.
  const live = listMockTrips();
  live.length = 0;
  live.push(...seed);
}

// ── Pull all trips + their items from Supabase into the cache ──────
// Returns true if the cache was actually replaced; false if Supabase
// errored or returned nothing, so the caller can fall back to mock.
async function loadTripsFromSupabase(): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data, error } = await sb
    .from("trips")
    .select("id, customer_name, store_label, partner, fare_base, tip, miles, status, current_step, created_at, trip_items(*)")
    .order("created_at", { ascending: false });
  if (error || !data || data.length === 0) return false;
  // PostgREST returns trip_items as the embedded array; normalise into our
  // local Trip type's `items` field.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const next: Trip[] = (data as any[]).map((r) => ({
    id:            r.id,
    customer_name: r.customer_name,
    store_label:   r.store_label,
    partner:       r.partner ?? "mcdonalds",
    fare_base:     Number(r.fare_base),
    tip:           Number(r.tip),
    miles:         Number(r.miles),
    status:        r.status,
    current_step:  r.current_step,
    created_at:    r.created_at,
    items: (r.trip_items ?? []).map((it: TripItem) => ({
      ...it,
      price: Number(it.price),
      qty:   Number(it.qty),
    })),
  }));
  const live = listMockTrips();
  live.length = 0;
  live.push(...next);
  return true;
}

/**
 * One-shot loader hook. Mount it at the top of any list page; the
 * `loaded` flag flips true after the cache is populated (or skipped
 * in mock mode), so the page can show a quick skeleton.
 */
export function useLoadTrips(): { loaded: boolean; reload: () => void } {
  const [loaded, setLoaded] = useState(!isSupabaseConfigured());
  const [tick,   setTick]   = useState(0);

  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured()) {
      resetMock();
      setLoaded(true);
      return;
    }
    loadTripsFromSupabase()
      .then((replaced) => {
        // Supabase errored or had nothing — keep the seeded mock feed
        // so the home page never shows "No offers right now".
        if (!replaced) resetMock();
      })
      .finally(() => { if (alive) setLoaded(true); });
    return () => { alive = false; };
  }, [tick]);

  return { loaded, reload: () => setTick((n) => n + 1) };
}

// ── Write-through mutators ─────────────────────────────────────────
//
// The UI keeps calling updateMockTrip / updateMockItem directly for the
// optimistic update; these helpers carry the same patch to Supabase in
// the background. Errors are surfaced via console.warn for now — a real
// build would push them onto a toast queue.

export async function updateTripRemote(id: string, patch: Partial<Trip>): Promise<void> {
  updateMockTrip(id, patch);
  const sb = getSupabase();
  if (!sb) return;
  // Strip embedded relations — Supabase rejects unknown columns.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { items, ...row } = patch;
  if (Object.keys(row).length === 0) return;
  const { error } = await sb.from("trips").update(row).eq("id", id);
  if (error) console.warn("[data] trip update failed:", error.message);
}

export async function updateItemRemote(
  tripId: string,
  itemId: string,
  patch: Partial<TripItem>,
): Promise<void> {
  updateMockItem(tripId, itemId, patch);
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from("trip_items").update(patch).eq("id", itemId);
  if (error) console.warn("[data] item update failed:", error.message);
}
