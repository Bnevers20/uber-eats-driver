"use client";

import { useRouter } from "next/navigation";
import { STORES, type StoreKey } from "@/lib/storeConfig";
import { SPARK_BRAND } from "@/lib/sparkBrand";
import { updateTripRemote } from "@/lib/data";
import { useNearbyLabel } from "@/lib/useNearbyLabel";
import type { Trip } from "@/lib/types";

/**
 * Spark Driver offer card. The card itself takes the partner's colour
 * — Walmart blue, Home Depot orange, Hibbett navy, etc. — so a glance
 * at the list reads as a mixed marketplace, but the app chrome stays
 * Spark Driver branded.
 *
 *   - partner pill (e.g. "Walmart" / "The Home Depot")
 *   - "{n} stops · pickup · drop-off" header, $estimate right
 *   - "Arrive ASAP" + store label + miles/mins line
 *   - REJECT (light gray) + ACCEPT (partner colour) buttons
 */
interface Props {
  trip:        Trip;
  onResolved?: () => void;
}

export default function OfferCard({ trip, onResolved }: Props) {
  const router = useRouter();
  // Look up the partner store; fall back to a Spark blue if a trip was
  // seeded with a partner key that's been retired from storeConfig.
  const partner =
    (STORES as Record<string, (typeof STORES)[StoreKey] | undefined>)[trip.partner] ??
    STORES.mcdonalds;
  const partnerColor = partner.primary || SPARK_BRAND.primary;

  // Reverse-geocode the driver's actual coords to a "City, ST" so the
  // pickup label reads as a local store instead of the demo "Fairfield".
  const nearby = useNearbyLabel();
  const storeLabel = nearby.city
    ? `${partner.name} - ${nearby.city}`
    : trip.store_label;

  const total = trip.fare_base + trip.tip;
  const mins  = Math.round((trip.miles / 30) * 60 + 10);

  function reject() {
    updateTripRemote(trip.id, { status: "completed" });
    onResolved?.();
  }
  function accept() {
    updateTripRemote(trip.id, { status: "accepted", current_step: 1 });
    router.push(`/trip/${trip.id}`);
  }

  return (
    <article className="rounded-2xl bg-white shadow-card overflow-hidden">
      {/* Partner pill */}
      <div className="px-5 pt-4">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white"
          style={{ background: partnerColor }}
        >
          {partner.name}
        </span>
      </div>

      {/* Top row */}
      <div className="px-5 pt-3 pb-3 flex items-start justify-between gap-4">
        <div>
          <div className="text-lg font-bold text-gray-900">2 stops</div>
          <div className="text-sm text-gray-500 mt-0.5">1 pickup · 1 drop-off</div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-extrabold tabular-nums leading-none" style={{ color: partnerColor }}>
            ${total.toFixed(2)}
          </div>
          <div className="text-xs text-gray-500 mt-1">Estimate</div>
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* Trip detail */}
      <div className="px-5 py-4">
        <div className="text-lg font-bold" style={{ color: partnerColor }}>Arrive ASAP</div>
        <div className="mt-1 text-base font-semibold text-gray-800">{storeLabel}</div>
        <div className="mt-1 text-sm text-gray-500">
          Trip estimate <span className="font-semibold text-gray-700">{trip.miles.toFixed(1)} miles</span> · {mins} mins
        </div>
      </div>

      <hr className="border-gray-100" />

      {/* Actions */}
      <div className="p-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={reject}
          className="rounded-full bg-gray-100 py-3.5 text-sm font-bold uppercase tracking-widest text-gray-700 hover:bg-gray-200"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={accept}
          className="rounded-full py-3.5 text-sm font-bold uppercase tracking-widest text-white"
          style={{ background: partnerColor }}
        >
          Accept
        </button>
      </div>
    </article>
  );
}
