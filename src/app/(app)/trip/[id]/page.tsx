"use client";

import { useState, use } from "react";
import { useRouter } from "next/navigation";
import { getStore } from "@/lib/storeConfig";
import { getMockTrip } from "@/lib/mock";
import { useLoadTrips, updateTripRemote } from "@/lib/data";
import { useDriverProfile } from "@/lib/driverProfile";
import { useNearbyLabel } from "@/lib/useNearbyLabel";
import { STORES, type StoreKey } from "@/lib/storeConfig";
import Stepper      from "@/components/Stepper";
import ShopItem     from "@/components/ShopItem";
import ExitPass     from "@/components/ExitPass";
import ScanablePass from "@/components/ScanablePass";
import type { TripItem } from "@/lib/types";

/**
 * Trip detail. 7-step flow mirrored from the Walmart Spark / Instacart
 * reference shots:
 *
 *   Chrome (primary background):
 *     - Back · Trip #XXXX · ⋯
 *     - Call / Text / Support row
 *     - Fare summary card
 *   Stepper (white bg, 7 circles)
 *   Step body (gray bg)
 *
 * Step 7 (Done) takes over the whole screen with the full-bleed
 * ExitPass and hides the bottom nav.
 */
export default function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id }     = use(params);
  const STORE      = getStore();
  const router     = useRouter();
  const { loaded } = useLoadTrips();
  const { profile } = useDriverProfile();
  const nearby     = useNearbyLabel();
  const trip       = getMockTrip(id);
  const [step, setStep] = useState<number>(trip?.current_step ?? 1);
  const [tick, setTick] = useState(0);
  void tick;

  // Hook-safe computed values — must run on every render, even before
  // the early-return guards below.
  const items     = trip?.items ?? [];
  const verified  = items.filter((i) => i.status === "verified" || i.status === "substituted" || i.status === "unavailable").length;
  const allDone   = items.length > 0 && verified === items.length;
  // Items actually leaving the store with the driver — what the customer
  // is paying for. Excludes "unavailable" (N/A) and "pending". Computed
  // inline (no useMemo) because the mock store mutates items in place;
  // a memo keyed on the array reference would never invalidate when a
  // single item's status flips and we'd serve a stale $0 total.
  const pickedUp  = items.filter((i) => i.status === "verified" || i.status === "substituted");
  const subtotal  = pickedUp.reduce((s, i) => s + i.price * i.qty, 0);
  const total     = (trip?.fare_base ?? 0) + (trip?.tip ?? 0);

  if (!loaded) {
    return (
      <main className="max-w-md mx-auto px-4 pt-10 text-center text-sm text-gray-500">
        Loading trip…
      </main>
    );
  }
  if (!trip) {
    return (
      <main className="max-w-md mx-auto px-4 pt-10 text-center">
        <h1 className="text-xl font-bold">Trip not found</h1>
        <button className="mt-4 underline text-sm" onClick={() => router.replace("/trips")}>
          Back to trips
        </button>
      </main>
    );
  }

  function advance(to: number) {
    setStep(to);
    updateTripRemote(trip!.id, { current_step: to });
  }

  const tripCode = trip.id.replace(/-/g, "").slice(0, 4).toUpperCase();

  const passCertId = trip.id.replace(/-/g, "").slice(0, 10).toUpperCase();

  // ── Step 4 — full takeover by ExitPass with checkout scan detection.
  // The cart total (subtotal) is what the customer paid, not the
  // driver's fare — that's what the pass should show.
  if (step === 4) {
    return (
      <ExitPass
        customer={trip.customer_name}
        total={subtotal}
        items={pickedUp}
        itemsCount={pickedUp.length}
        driverName={profile.username ?? "Driver"}
        certId={passCertId}
        onScanned={() => advance(5)}
        onLeave={() => advance(5)}
      />
    );
  }

  // ── Step 7 — delivered. Quick win screen + back to trips list.
  if (step === 7) {
    return (
      <main
        className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-white"
        style={{ background: STORE.primary }}
      >
        <div className="h-24 w-24 rounded-full bg-white/15 flex items-center justify-center mb-6">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-center">Delivered ✓</h1>
        <p className="mt-2 text-white/80 text-center">
          Order handed off to {trip.customer_name}.
        </p>
        <div className="mt-6 rounded-2xl bg-white/15 px-5 py-3 text-center">
          <div className="text-[11px] uppercase tracking-widest opacity-80">You earned</div>
          <div className="text-3xl font-extrabold tabular-nums">${total.toFixed(2)}</div>
        </div>
        <button
          type="button"
          onClick={() => {
            updateTripRemote(trip.id, { status: "completed" });
            router.replace("/trips");
          }}
          className="mt-10 rounded-full bg-white text-base font-bold tracking-widest px-10 py-3.5"
          style={{ color: STORE.primary }}
        >
          NEXT OFFER →
        </button>
      </main>
    );
  }

  return (
    <main className="bg-gray-100 min-h-dvh">
      {/* ── Chrome ── */}
      <div className="text-white" style={{ background: STORE.primary }}>
        {/* Back + title + ⋯ */}
        <div className="px-4 pt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="h-9 w-9 flex items-center justify-center -ml-2"
            aria-label="Back"
          >
            <BackIcon />
          </button>
          <div className="font-bold text-lg">Trip #{tripCode}</div>
          <button className="h-9 w-9 flex items-center justify-center -mr-2" aria-label="More">
            <DotsIcon />
          </button>
        </div>

        {/* Call / Text / Support */}
        <div className="px-4 mt-4 grid grid-cols-3 gap-2">
          <PillButton icon={<PhoneIcon />}  label="Call" />
          <PillButton icon={<EditIcon  />} label="Text" />
          <PillButton icon={<SosIcon   />} label="Support" />
        </div>

        {/* Fare card */}
        <div className="px-4 pt-3 pb-5">
          <div className="rounded-2xl bg-white/15 backdrop-blur-sm p-4 flex items-end justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold tracking-widest uppercase opacity-90">
                {items.length} ITEMS · {trip.miles.toFixed(1)} MI
              </div>
              <div className="text-4xl font-extrabold tabular-nums leading-none mt-1">
                ${total.toFixed(2)}
              </div>
            </div>
            <div className="text-right text-sm leading-tight">
              <div className="opacity-80 text-xs">Base</div>
              <div className="font-bold tabular-nums">${trip.fare_base.toFixed(2)}</div>
              <div className="opacity-80 text-xs mt-1">Tip</div>
              <div className="font-bold tabular-nums">${trip.tip.toFixed(2)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Stepper ── */}
      <Stepper current={step} />

      {/* ── Step body ── */}
      <div className="px-4 pt-5 pb-8 space-y-4">
        {step === 1 && (
          <StoreStep
            onArrived={() => advance(2)}
            storeLabel={(() => {
              const p = (STORES as Record<string, (typeof STORES)[StoreKey] | undefined>)[trip.partner] ?? STORES.mcdonalds;
              return nearby.city ? `${p.name} - ${nearby.city}` : p.storeLabel;
            })()}
          />
        )}
        {step === 2 && (
          <ShopStep
            items={items}
            allDone={allDone}
            customer={trip.customer_name}
            subtotal={subtotal}
            partner={trip.partner}
            onDone={() => advance(3)}
            onChange={() => setTick((n) => n + 1)}
          />
        )}
        {step === 3 && <VerifyStep verified={verified} total={items.length} onContinue={() => advance(4)} />}
        {/* Step 4 is rendered above as a full-screen ExitPass takeover. */}
        {step === 5 && <DriveStep customer={trip.customer_name} miles={trip.miles} onArrived={() => advance(6)} />}
        {step === 6 && <ArriveStep onHandoff={() => advance(7)} />}
      </div>
    </main>
  );
}

function PillButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      className="flex items-center justify-center gap-2 rounded-xl bg-white/15 py-3 text-sm font-bold"
    >
      {icon} {label}
    </button>
  );
}

/* ── Step bodies ────────────────────────────────────────────────── */

function StoreStep({ onArrived, storeLabel }: { onArrived: () => void; storeLabel: string }) {
  const STORE = getStore();
  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-white shadow-card overflow-hidden">
        {/* Card header strip — tinted in primary */}
        <header
          className="px-5 py-3 flex items-center gap-2 text-sm font-bold"
          style={{ background: `${STORE.primary}10`, color: STORE.primary }}
        >
          <StoreIcon /> Store Arrival
        </header>

        <div className="p-5 space-y-4">
          <div>
            <div className="font-extrabold text-xl text-gray-900">{storeLabel}</div>
            <div className="text-sm text-gray-500 mt-0.5">{storeLabel}</div>
          </div>

          {/* Amber pickup instructions panel */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
            <div className="text-sm font-bold text-amber-800">Pickup Instructions</div>
            <div className="text-sm text-amber-700 mt-0.5">
              Check in with store associate upon arrival.
            </div>
          </div>

          {/* Bay # */}
          <label className="block">
            <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">
              Pickup Bay # (Optional)
            </span>
            <input
              type="text"
              placeholder="e.g. Bay 4"
              className="w-full rounded-xl border border-gray-200 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[var(--store-primary)] focus:border-[var(--store-primary)]"
            />
          </label>

          {/* 3-button row */}
          <div className="grid grid-cols-3 gap-2 text-sm font-bold">
            <SecondaryButton icon={<NavIcon  />} label="Navigate" />
            <SecondaryButton icon={<PhoneIcon />} label="Call Store" />
            <button
              type="button"
              onClick={onArrived}
              className="rounded-full py-2.5 text-white flex items-center justify-center gap-1.5"
              style={{ background: STORE.primary }}
            >
              <CheckMini /> I&apos;ve Arrived
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onArrived}
        className="w-full rounded-2xl py-4 text-white font-bold flex items-center justify-center gap-2"
        style={{ background: STORE.primary }}
      >
        <ChevronRightMini /> I&apos;ve Arrived at Store
      </button>
    </section>
  );
}

function ShopStep({
  items, allDone, customer, subtotal, partner, onDone, onChange,
}: {
  items: TripItem[]; allDone: boolean; customer: string; subtotal: number; partner: string; onDone: () => void; onChange: () => void;
}) {
  const STORE = getStore();
  // Group by category in insertion order
  const byCat = items.reduce<Record<string, TripItem[]>>((acc, it) => {
    (acc[it.category] = acc[it.category] || []).push(it);
    return acc;
  }, {});
  const verified = items.filter((i) => i.status === "verified" || i.status === "substituted" || i.status === "unavailable").length;
  const pct      = items.length === 0 ? 0 : Math.round((verified / items.length) * 100);

  return (
    <section className="space-y-4">
      {/* Top "Shop for Items" card */}
      <div className="rounded-2xl bg-white shadow-card p-5">
        <div className="flex items-start gap-4">
          <div
            className="shrink-0 h-12 w-12 rounded-full flex items-center justify-center"
            style={{ background: `${STORE.primary}1a`, color: STORE.primary }}
          >
            <BagIcon />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-lg text-gray-900">Shop for Items</div>
            <div className="text-sm text-gray-500 mt-0.5">
              Scan barcodes to verify items as you collect them
            </div>
          </div>
        </div>
        <div className="mt-4 space-y-1">
          <div className="text-sm">
            <span className="font-bold text-gray-900">Customer:</span>{" "}
            <span className="text-gray-700">{customer}</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-500">Total Items: </span>
            <span className="font-bold" style={{ color: STORE.primary }}>{items.length} items</span>
          </div>
          <div className="text-sm">
            <span className="text-gray-500">Estimated Total: </span>
            <span className="font-bold text-emerald-600 tabular-nums">${subtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Progress strip */}
      <div className="px-1 flex items-center justify-between text-sm">
        <span className="font-bold text-gray-700">{verified}/{items.length} items done</span>
        {allDone && (
          <span className="font-bold text-emerald-600 inline-flex items-center gap-1">
            <CheckCircle /> All done
          </span>
        )}
      </div>
      <div className="-mt-2 h-1.5 rounded-full bg-gray-200 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: STORE.primary }} />
      </div>

      {/* Items grouped by category */}
      {Object.entries(byCat).map(([cat, list]) => (
        <div key={cat} className="space-y-3">
          <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-gray-500">
            <span>{cat}</span>
            <span className="flex-1 h-px bg-gray-200" />
            <span>{list.length}</span>
          </div>
          <ul className="space-y-3">
            {list.map((it) => <ShopItem key={it.id} item={it} partner={partner} onChange={onChange} />)}
          </ul>
        </div>
      ))}

      <button
        type="button"
        onClick={onDone}
        disabled={!allDone && items.length > 0}
        className="w-full rounded-2xl py-4 text-white font-bold flex items-center justify-center gap-2 disabled:bg-gray-300"
        style={allDone ? { background: STORE.primary } : items.length === 0 ? { background: STORE.primary } : undefined}
      >
        <ChevronRightMini />
        {allDone || items.length === 0 ? "All Items Handled" : "Start Shopping / Pickup"}
      </button>
    </section>
  );
}

function VerifyStep({ verified, total, onContinue }: { verified: number; total: number; onContinue: () => void }) {
  const STORE = getStore();
  const ok    = verified === total;
  return (
    <section className="rounded-2xl bg-white shadow-card p-5 space-y-3">
      <div className="text-xs font-bold uppercase tracking-widest text-gray-400">Step 3 · Verify</div>
      <h2 className="text-xl font-extrabold text-gray-900">
        {ok ? "Everything checked." : "Almost there."}
      </h2>
      <p className="text-sm text-gray-500">
        Confirm each item is bagged with the customer&apos;s order. {verified} of {total} handled.
      </p>
      <button
        type="button"
        onClick={onContinue}
        className="w-full rounded-2xl py-3.5 text-white font-bold"
        style={{ background: STORE.primary }}
      >
        Confirm verified
      </button>
    </section>
  );
}

function ScanStep({ code, onScanned }: { code: string; onScanned: () => void }) {
  const STORE = getStore();
  return (
    <section className="space-y-4">
      <div className="rounded-2xl bg-white shadow-card p-5">
        <div className="flex items-start gap-4">
          <div
            className="shrink-0 h-12 w-12 rounded-full flex items-center justify-center"
            style={{ background: `${STORE.primary}1a`, color: STORE.primary }}
          >
            <ReceiptIcon />
          </div>
          <div>
            <div className="font-extrabold text-lg text-gray-900">Show the receipt barcode</div>
            <div className="text-sm text-gray-500 mt-0.5">
              Hold the phone face-up. The store associate scans the barcode below; the front
              camera senses the scanner approaching and beeps to confirm.
            </div>
          </div>
        </div>
      </div>

      <ScanablePass code={code} onScanned={onScanned} />
    </section>
  );
}

function ReceiptIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 2v20l3-2 3 2 3-2 3 2 3-2V2" />
      <line x1="8"  y1="8"  x2="16" y2="8" />
      <line x1="8"  y1="12" x2="16" y2="12" />
      <line x1="8"  y1="16" x2="12" y2="16" />
    </svg>
  );
}

function DriveStep({ customer, miles, onArrived }: { customer: string; miles: number; onArrived: () => void }) {
  const STORE = getStore();
  return (
    <section className="rounded-2xl bg-white shadow-card p-5 space-y-3">
      <div className="text-xs font-bold uppercase tracking-widest text-gray-400">Step 5 · Drive</div>
      <h2 className="text-xl font-extrabold text-gray-900">En route to {customer}</h2>
      <p className="text-sm text-gray-500">
        ~{miles.toFixed(1)} miles. Keep the app open for navigation pings.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <SecondaryButton icon={<NavIcon  />} label="Navigate" />
        <SecondaryButton icon={<PhoneIcon />} label="Call customer" />
      </div>
      <button
        type="button"
        onClick={onArrived}
        className="w-full rounded-2xl py-3.5 text-white font-bold"
        style={{ background: STORE.primary }}
      >
        I&apos;ve arrived at customer
      </button>
    </section>
  );
}

function ArriveStep({ onHandoff }: { onHandoff: () => void }) {
  const STORE = getStore();
  return (
    <section className="rounded-2xl bg-white shadow-card p-5 space-y-3">
      <div className="text-xs font-bold uppercase tracking-widest text-gray-400">Step 6 · Arrive</div>
      <h2 className="text-xl font-extrabold text-gray-900">Pickup handoff</h2>
      <p className="text-sm text-gray-500">
        Greet the customer, confirm the name, and hand off the bags.
      </p>
      <button
        type="button"
        onClick={onHandoff}
        className="w-full rounded-2xl py-3.5 text-white font-bold"
        style={{ background: STORE.primary }}
      >
        Handoff complete
      </button>
    </section>
  );
}

function SecondaryButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      className="flex items-center justify-center gap-1.5 rounded-full bg-gray-100 py-2.5 text-sm font-bold text-gray-700"
    >
      {icon} {label}
    </button>
  );
}

/* ── Icons ───────────────────────────────────────────────────────── */

function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function DotsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <circle cx="5"  cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </svg>
  );
}
function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function SosIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <line x1="8" y1="15" x2="16" y2="15" />
      <line x1="9" y1="9" x2="9.01" y2="9" />
      <line x1="15" y1="9" x2="15.01" y2="9" />
    </svg>
  );
}
function StoreIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 9l1-5h16l1 5" />
      <path d="M5 9v11h14V9" />
      <path d="M9 22V12h6v10" />
    </svg>
  );
}
function BagIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6L18 2z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
function NavIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}
function CheckMini() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function CheckCircle() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <polyline points="9 12 11.5 14.5 16 9.5" />
    </svg>
  );
}
function ChevronRightMini() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
