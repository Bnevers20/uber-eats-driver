"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { getStore, type StoreKey } from "@/lib/storeConfig";
import { updateItemRemote } from "@/lib/data";
import { playBeep } from "@/lib/scanSound";
import type { TripItem } from "@/lib/types";

// Lazy-load the camera modal so its @zxing payload only ships when
// the shopper actually taps Scan on an item.
const ScanItemModal = dynamic(() => import("./ScanItemModal"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center text-white/70 text-sm font-bold">
      Starting camera…
    </div>
  ),
});

const SubstituteModal = dynamic(() => import("./SubstituteModal"), {
  ssr: false,
});

/**
 * Single line item on the Shop step. Reference layout:
 *
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │ ┌────┐  [Pending|Verified pill]                      [O / ✓]│
 *   │ │imgX│  Item Name (strikethrough if verified)               │
 *   │ │ ✓  │  Qty N ea · $price · barcode                         │
 *   │ └────┘  Aisle X · Sec Y · Mod Z                             │
 *   │         Scan | Sub | N/A | Qty±  (only while Pending)        │
 *   └──────────────────────────────────────────────────────────────┘
 *
 * Scan plays the beep + marks Verified. Sub / N/A flip into the
 * corresponding status. Qty +/- adjusts.
 */
interface Props {
  item:    TripItem;
  partner?: string;       // drives the substitution candidate list
  onChange?: () => void;
}

export default function ShopItem({ item, partner = "mcdonalds", onChange }: Props) {
  const partnerKey = partner as StoreKey;
  const STORE = getStore();
  const done   = item.status === "verified";
  const sub    = item.status === "substituted";
  const navail = item.status === "unavailable";
  const finalised = done || sub || navail;
  // Open the full-screen Scandit-style camera modal on Scan tap.
  const [scanning, setScanning] = useState(false);
  // Bottom sheet showing substitution candidates from the partner shelf.
  const [subbing,  setSubbing]  = useState(false);

  function openScan() {
    setScanning(true);
  }
  function onVerified() {
    // ScanItemModal already played the beep + showed the confirmation.
    setScanning(false);
    updateItemRemote(item.trip_id, item.id, { status: "verified" });
    onChange?.();
  }
  function quickScan() {
    // Manual one-tap fallback used by the round check button on the
    // right — plays beep, no camera modal.
    playBeep();
    updateItemRemote(item.trip_id, item.id, { status: "verified" });
    onChange?.();
  }
  function openSubstitute() {
    setSubbing(true);
  }
  function applySubstitution(patch: Partial<TripItem>) {
    setSubbing(false);
    updateItemRemote(item.trip_id, item.id, patch);
    onChange?.();
  }
  function unavailable() {
    updateItemRemote(item.trip_id, item.id, { status: "unavailable" });
    onChange?.();
  }
  function changeQty(delta: number) {
    const next = Math.max(1, item.qty + delta);
    updateItemRemote(item.trip_id, item.id, { qty: next });
    onChange?.();
  }

  // Status pill styling
  const pill =
    done   ? { bg: "#d1fae5", fg: "#065f46", label: "Verified" } :
    sub    ? { bg: "#fef3c7", fg: "#92400e", label: "Substituted" } :
    navail ? { bg: "#e5e7eb", fg: "#374151", label: "Not available" } :
             { bg: "#f3f4f6", fg: "#6b7280", label: "Pending" };

  return (
    <li
      className="rounded-2xl bg-white p-4 border-2 transition-colors"
      style={{
        borderColor: done ? "#a7f3d0" : "transparent",
      }}
    >
      <div className="flex items-start gap-3">
        {/* Image placeholder with check overlay when done */}
        <div className="relative shrink-0">
          <div className="h-14 w-14 rounded-xl bg-gray-100 flex items-center justify-center text-gray-300">
            <ImageOffIcon />
          </div>
          {done && (
            <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-bold border-2 border-white">
              ✓
            </div>
          )}
        </div>

        {/* Body */}
        <div className="min-w-0 flex-1">
          <span
            className="inline-block px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold rounded"
            style={{ background: pill.bg, color: pill.fg }}
          >
            {pill.label}
          </span>
          <div className={`mt-1 font-bold ${done ? "text-gray-400 line-through" : "text-gray-900"} truncate`}>
            {item.name}
          </div>
          <div className="text-xs text-gray-500 mt-0.5 truncate">
            Qty {item.qty} ea · ${item.price.toFixed(2)}{item.barcode ? ` · ${item.barcode}` : ""}
          </div>
          {item.aisle && (
            <div className="text-xs text-gray-500 mt-0.5 truncate">{item.aisle}</div>
          )}
        </div>

        {/* Right-hand action — circular check / plus */}
        <div className="shrink-0">
          {done ? (
            <div
              className="h-10 w-10 rounded-full flex items-center justify-center text-white"
              style={{ background: STORE.primary }}
            >
              ✓
            </div>
          ) : (
            <button
              type="button"
              onClick={quickScan}
              aria-label="Mark verified"
              className="h-10 w-10 rounded-full border-2 border-gray-200 text-gray-400 flex items-center justify-center hover:text-gray-600"
            >
              <PlusIcon />
            </button>
          )}
        </div>
      </div>

      {/* Action row — only on pending */}
      {!finalised && (
        <div className="mt-3 grid grid-cols-4 gap-2 text-[11px] font-bold uppercase tracking-widest text-gray-500">
          <ActionButton onClick={openScan}      icon={<ScanIcon />}     label="Scan" />
          <ActionButton onClick={openSubstitute} icon={<SwapIcon />}    label="Sub"  />
          <ActionButton onClick={unavailable} icon={<DashIcon />}     label="N/A"  />
          <div className="flex items-center justify-center gap-1.5">
            <button onClick={() => changeQty(-1)} className="h-6 w-6 rounded-full bg-gray-100 font-bold text-gray-600">−</button>
            <span className="text-gray-900 text-sm font-bold tabular-nums">{item.qty}</span>
            <button onClick={() => changeQty(+1)} className="h-6 w-6 rounded-full bg-gray-100 font-bold text-gray-600">+</button>
          </div>
        </div>
      )}

      {scanning && (
        <ScanItemModal
          item={item}
          onVerified={onVerified}
          onClose={() => setScanning(false)}
        />
      )}
      {subbing && (
        <SubstituteModal
          partner={partnerKey}
          item={item}
          onPick={applySubstitution}
          onClose={() => setSubbing(false)}
        />
      )}
    </li>
  );
}

function ActionButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100">
      <span className="text-gray-500">{icon}</span>
      {label}
    </button>
  );
}

/* ── Icons ───────────────────────────────────────────────────────── */

function ImageOffIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="2" y1="2" x2="22" y2="22" />
      <path d="M21 15.17V5a2 2 0 0 0-2-2H7.83" />
      <path d="M3 5v14a2 2 0 0 0 2 2h14" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="12" y1="5"  x2="12" y2="19" />
      <line x1="5"  y1="12" x2="19" y2="12" />
    </svg>
  );
}
function ScanIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <path d="M7 8v8M11 8v8M15 8v8M19 8v8" />
    </svg>
  );
}
function SwapIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}
function DashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
