"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { getStore } from "@/lib/storeConfig";

const BRAND = getStore();
import { playBeep } from "@/lib/scanSound";
import type { TripItem } from "@/lib/types";

/**
 * Full-screen barcode scanner used per-item on the Shop step — modelled
 * on Scandit's overlay (the SDK Instacart actually ships with):
 *
 *   - live back-camera video filling the screen
 *   - dimmed surround + a transparent rounded "scan window" framed by
 *     green corner brackets
 *   - on detected barcode: a green check fills the centre, "Item
 *     verified" label, scan beep, then auto-close after 1.4s
 *   - top header carries the item being scanned (name + price)
 *   - "Can't scan barcode" escape hatch fires the same beep+verified
 *     path so the demo never dead-ends
 *
 * @zxing/browser handles every retail barcode format (Code-128, EAN,
 * UPC, etc.) so this works on real product barcodes out of the box.
 */
interface Props {
  item:      TripItem;
  onVerified: () => void;     // called after the 1.4s confirmation
  onClose:    () => void;     // manual dismiss (back arrow)
}

export default function ScanItemModal({ item, onVerified, onClose }: Props) {
  const videoRef  = useRef<HTMLVideoElement | null>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [hit,    setHit]   = useState(false);
  const [error,  setError] = useState<string | null>(null);

  // ── Camera + decoder ────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
        streamRef.current = stream;
        const v = videoRef.current!;
        v.srcObject   = stream;
        v.muted       = true;
        v.playsInline = true;
        await v.play().catch(() => {});

        const reader = new BrowserMultiFormatReader();
        readerRef.current = reader;
        reader.decodeFromVideoElement(v, (result) => {
          if (!alive || hit) return;
          if (result) fire();
        });
      } catch (e) {
        const msg = (e as Error)?.message ?? String(e);
        setError(msg);
      }
    }
    function fire() {
      if (!alive) return;
      alive = false;
      setHit(true);
      playBeep();
      setTimeout(() => onVerified(), 1400);
    }
    start();
    return () => {
      alive = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      readerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function manualFire() {
    if (hit) return;
    setHit(true);
    playBeep();
    setTimeout(() => onVerified(), 1400);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Top header (white card on a dim background) */}
      <header className="absolute top-0 inset-x-0 z-10 bg-white px-4 pt-3 pb-3 shadow-md flex items-center gap-3">
        <button type="button" onClick={onClose} aria-label="Back" className="text-gray-800 -ml-1">
          <BackIcon />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Scan item</div>
          <div className="font-bold text-gray-900 truncate">{item.name}</div>
          <div className="text-xs text-gray-500 tabular-nums">{item.category} · ${item.price.toFixed(2)}</div>
        </div>
        <button
          type="button"
          onClick={manualFire}
          className="text-xs font-bold"
          style={{ color: "#ef4444" }}
        >
          Can&apos;t scan barcode
        </button>
      </header>

      {/* Camera surface */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Reticle overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="relative rounded-2xl transition-colors"
          style={{
            width:      "78%",
            aspectRatio: "1 / 1",
            border:     `2.5px dashed ${hit ? "#10b981" : BRAND.primary}`,
            background: hit ? "rgba(16,185,129,0.18)" : "transparent",
            boxShadow:  hit
              ? "0 0 0 9999px rgba(0,0,0,0.45)"
              : "0 0 0 9999px rgba(0,0,0,0.55)",
            transition: "all 200ms ease",
          }}
        >
          {/* Corner brackets */}
          {[
            { top: -8, left: -8,    r:   0 },
            { top: -8, right: -8,   r:  90 },
            { bottom: -8, right: -8, r: 180 },
            { bottom: -8, left: -8,  r: 270 },
          ].map((c, i) => (
            <span
              key={i}
              aria-hidden
              className="absolute w-8 h-8"
              style={c as React.CSSProperties}
            >
              <span
                className="absolute inset-0"
                style={{
                  transform: `rotate(${c.r}deg)`,
                  background: hit ? "#10b981" : BRAND.primary,
                  clipPath: "polygon(0 0, 100% 0, 100% 14%, 14% 14%, 14% 100%, 0 100%)",
                }}
              />
            </span>
          ))}

          {/* Verified centre */}
          {hit && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
              <div className="h-20 w-20 rounded-full bg-emerald-500 flex items-center justify-center shadow-xl">
                <BigCheck />
              </div>
              <div className="mt-4 px-4 py-1.5 rounded-full bg-emerald-500 text-white font-bold text-sm shadow">
                Item verified
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SCANDIT-like watermark + capture button at the foot */}
      <div className="absolute inset-x-0 bottom-0 px-4 pt-3 pb-8 flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-widest font-bold text-white/70">
          {hit ? "" : "SCANDIT"}
        </div>
        <button
          type="button"
          onClick={manualFire}
          aria-label="Confirm scan"
          className="h-14 w-14 rounded-full bg-white shadow-xl border-4 border-gray-300 active:scale-95 transition-transform"
        />
        <div className="w-12" />
      </div>

      {error && (
        <div className="absolute inset-x-3 bottom-28 rounded-xl bg-white p-3 text-sm text-red-700 font-bold">
          {error} — tap the white button to mark verified manually.
        </div>
      )}
    </div>
  );
}

function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function BigCheck() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="text-white" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
