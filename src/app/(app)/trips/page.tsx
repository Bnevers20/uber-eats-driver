"use client";

import { useState } from "react";
import Link from "next/link";
import { STORES, type StoreKey } from "@/lib/storeConfig";
import { SPARK_BRAND } from "@/lib/sparkBrand";
import { listMockTrips } from "@/lib/mock";
import { useLoadTrips } from "@/lib/data";
import { useNearbyLabel } from "@/lib/useNearbyLabel";
import type { Trip, TripStatus } from "@/lib/types";

/**
 * "Offers" history. Dark navy hero header with the page title and a
 * three-tab strip (Available / Active / Completed). Trip rows are
 * compact cards with a circular accent icon, customer + store, status
 * pill + items count, and the fare on the right with a chevron.
 */
const TABS: { key: TripStatus; label: string }[] = [
  { key: "available", label: "Available" },
  { key: "accepted",  label: "Active"    },
  { key: "completed", label: "Completed" },
];

// Navy works for both Walmart (blue) and Target (red) — it's a dark
// neutral that lets the store accent stay reserved for action items.
const NAVY = "#0F1E3D";

export default function TripsPage() {
  const { loaded }    = useLoadTrips();
  // Default to Available so the driver lands on actionable offers,
  // not an empty Active list.
  const [tab, setTab] = useState<TripStatus>("available");
  const trips = listMockTrips().filter((t) => t.status === tab);

  return (
    <main className="min-h-dvh">
      {/* ── Navy header with tabs ──────────────────────────────── */}
      <header
        className="px-5 pt-6 pb-0 text-white"
        style={{ background: NAVY }}
      >
        <h1 className="text-3xl font-extrabold tracking-tight">Offers</h1>
        <nav className="mt-4 grid grid-cols-3 text-center text-sm font-bold">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className="relative pb-3 transition-colors"
                style={{ color: active ? "#ffffff" : "rgba(255,255,255,0.5)" }}
              >
                {t.label}
                {active && (
                  <span
                    className="absolute left-1/4 right-1/4 -bottom-px h-1 rounded-full"
                    style={{ background: SPARK_BRAND.accent }}
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* ── Trip list ──────────────────────────────────────────── */}
      <section className="px-5 pt-5 pb-6 space-y-3 bg-gray-100 min-h-[50vh]">
        {!loaded ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-card">
            Loading…
          </div>
        ) : trips.length === 0 ? (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-card">
            No {tab} trips yet.
          </div>
        ) : (
          <ul className="space-y-3">
            {trips.map((t) => <TripRow key={t.id} trip={t} />)}
          </ul>
        )}
      </section>
    </main>
  );
}

function TripRow({ trip }: { trip: Trip }) {
  // Each row colours itself by the trip's partner, not the deploy.
  const partner =
    (STORES as Record<string, (typeof STORES)[StoreKey] | undefined>)[trip.partner] ??
    STORES.mcdonalds;
  const partnerColor = partner.primary || SPARK_BRAND.primary;
  // Tag the row with the driver's actual city once geolocation resolves.
  const nearby = useNearbyLabel();
  const storeLabel = nearby.city
    ? `${partner.name} - ${nearby.city}`
    : trip.store_label;
  const total       = trip.fare_base + trip.tip;
  const items       = trip.items?.length ?? 0;
  const isActive    = trip.status === "accepted";
  const isCompleted = trip.status === "completed";
  const statusLabel = isActive ? "ACCEPTED" : isCompleted ? "DELIVERED" : "AVAILABLE";
  // Tapping an Available offer opens the trip flow too so the user
  // can browse the items / try the scanner without committing.
  const target      = (isActive || !isCompleted) ? `/trip/${trip.id}` : "#";

  return (
    <li>
      <Link
        href={target}
        className="block rounded-2xl bg-white shadow-card p-4 active:scale-[0.99] transition-transform"
      >
        <div className="flex items-center gap-3">
          {/* Status icon disc */}
          <div
            className="shrink-0 h-11 w-11 rounded-full border-2 flex items-center justify-center"
            style={{ borderColor: partnerColor, color: partnerColor, background: `${partnerColor}11` }}
          >
            <CheckIcon />
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-bold text-gray-900 truncate">{trip.customer_name}</div>
            <div className="text-sm text-gray-500 truncate">{storeLabel}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <span
                className="px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold rounded-full"
                style={{
                  background: `${partnerColor}1a`,
                  color:      partnerColor,
                }}
              >
                {statusLabel}
              </span>
              <span className="text-sm text-gray-500">{items} item{items === 1 ? "" : "s"}</span>
            </div>
          </div>

          <div className="text-right shrink-0 flex items-center gap-1">
            <span className="text-xl font-extrabold tabular-nums" style={{ color: partnerColor }}>
              ${total.toFixed(2)}
            </span>
            <ChevronRight />
          </div>
        </div>
      </Link>
    </li>
  );
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
