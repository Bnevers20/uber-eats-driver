"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import JsBarcode from "jsbarcode";
import { getStore } from "@/lib/storeConfig";
import { playBeep } from "@/lib/scanSound";
import type { TripItem } from "@/lib/types";

/**
 * Full-screen exit pass modelled on the Walmart Spark "Thanks for
 * shopping for your community!" screen — solid-blue header, an
 * inline illustration of the driver + customer pickup, then a single
 * white card with the pass details and one prominent CTA. Matches
 * the production Spark Driver screen the team uses today.
 *
 * Two modes:
 *   - `onScanned` provided → checkout (step 4 in the trip flow).
 *     Front-camera proximity loop fires the scan beep when the
 *     cashier brings their gun over the screen, then auto-advances
 *     to the drop-off step. "I was scanned" subtle fallback below.
 *   - `onScanned` omitted → terminal "leave the store" pass with the
 *     legacy bottom CTA.
 */
interface Props {
  customer:    string;
  total:       number;             // cart subtotal (what the customer paid)
  items?:      TripItem[];         // drives the breakdown list
  itemsCount:  number;
  driverName:  string;
  certId:      string;             // barcode payload
  onScanned?:  () => void;
  onLeave:     () => void;
}

export default function ExitPass({
  customer, total, items, itemsCount, driverName, certId, onScanned, onLeave,
}: Props) {
  const STORE     = getStore();
  const barRef    = useRef<SVGSVGElement | null>(null);
  const videoRef  = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scanned, setScanned]         = useState(false);
  // Auto-arm on mount — the tap that advanced from Verify to Checkout
  // still counts as the user-gesture context for getUserMedia in most
  // browsers. If iOS Safari rejects it, the catch block flips this
  // back to false and surfaces the "Enable scan detection" button as
  // a recovery path.
  const [scanArmed, setScanArmed]     = useState(true);
  const [scanError, setScanError]     = useState<string | null>(null);
  const checkout = Boolean(onScanned);

  // ── Date strip for the header ────────────────────────────────
  const now      = new Date();
  const datePart = now.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });

  // Render the barcode once on mount.
  useEffect(() => {
    if (!barRef.current) return;
    try {
      JsBarcode(barRef.current, certId, {
        format:        "CODE128",
        lineColor:     "#0a0a0a",
        background:    "#ffffff",
        width:         3,
        height:        90,
        displayValue:  false,
        margin:        0,
      });
    } catch { /* no-op */ }
  }, [certId]);

  // Beep is no longer fired on mount — it should only sound when the
  // pass is actually scanned (red-light detection) or the driver taps
  // "I was scanned" / "Mark as scanned manually".

  // ── Hide the bottom nav while the exit pass is up ─────────────
  useEffect(() => {
    document.body.classList.add("hide-bottom-nav");
    return () => { document.body.classList.remove("hide-bottom-nav"); };
  }, []);

  // ── Front-camera proximity scan detection (checkout mode only) ─
  // Gated behind scanArmed — iOS Safari refuses getUserMedia outside
  // a user-gesture context, so the driver taps "Enable scan detection"
  // and the camera + detection loop kicks off in the same call stack.
  useEffect(() => {
    if (!checkout || !scanArmed || scanned) return;
    let alive  = true;
    let stream: MediaStream | null = null;
    let raf    = 0;
    const recent: number[]    = [];
    const recentRed: number[] = [];
    let baselineBrightness = 0;
    let baselineRedRatio   = 1;
    let calibratedAt       = 0;

    async function openCamera(): Promise<MediaStream> {
      const tries: MediaStreamConstraints[] = [
        { video: { facingMode: { ideal: "user" } }, audio: false },
        { video: { facingMode: "user" },             audio: false },
        { video: true,                               audio: false },
        { video: true },
      ];
      let lastErr: unknown = null;
      for (const c of tries) {
        try { return await navigator.mediaDevices.getUserMedia(c); }
        catch (e) { lastErr = e; }
      }
      throw lastErr ?? new Error("Camera unavailable");
    }

    async function start() {
      try {
        stream = await openCamera();
        if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject   = stream;
        v.muted       = true;
        v.playsInline = true;
        await v.play().catch(() => {});

        const canvas = canvasRef.current!;
        canvas.width  = 32;
        canvas.height = 24;
        const cctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!cctx) return;
        const startedAt = performance.now();

        const tick = () => {
          if (!alive || scanned) return;
          if (v.videoWidth === 0 || v.videoHeight === 0) {
            raf = requestAnimationFrame(tick);
            return;
          }
          cctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const img = cctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let r = 0, g = 0, b = 0;
          const pixelCount = img.length / 4;
          for (let i = 0; i < img.length; i += 4) {
            r += img[i]; g += img[i + 1]; b += img[i + 2];
          }
          const avgR = r / pixelCount;
          const avgG = g / pixelCount;
          const avgB = b / pixelCount;
          const brightness = (avgR + avgG + avgB) / 3;
          const redRatio   = avgR / Math.max(1, (avgG + avgB) / 2);

          recent.push(brightness);    if (recent.length    > 30) recent.shift();
          recentRed.push(redRatio);   if (recentRed.length > 30) recentRed.shift();

          if (performance.now() - startedAt < 1200) {
            raf = requestAnimationFrame(tick);
            return;
          }
          if (!calibratedAt) {
            baselineBrightness = recent.reduce((s, v) => s + v, 0) / recent.length;
            baselineRedRatio   = recentRed.reduce((s, v) => s + v, 0) / recentRed.length;
            calibratedAt = performance.now();
          }

          const darkened  = brightness < baselineBrightness * 0.70;
          const redSpike  = redRatio   > baselineRedRatio + 0.20;
          const sharpDrop = recent.length >= 3 && brightness < recent[recent.length - 3] * 0.55;

          if (darkened || redSpike || sharpDrop) {
            fire();
            return;
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) {
        const name = (e as { name?: string })?.name ?? "Camera error";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setScanError("Camera permission denied — use the manual button.");
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setScanError("No camera on this device — use the manual button.");
        } else {
          setScanError("Couldn't start scan detection.");
        }
        setScanArmed(false);
      }
    }

    function fire() {
      if (!alive) return;
      alive = false;
      setScanned(true);
      playBeep();
      setTimeout(() => onScanned?.(), 1400);
    }

    start();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [checkout, scanArmed, scanned, onScanned]);

  function manualScan() {
    if (scanned) return;
    setScanned(true);
    playBeep();
    setTimeout(() => onScanned?.(), 1400);
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-gray-50">
      {/* ── Top blue area: hamburger + title ─────────────────────── */}
      <div
        className="px-5 pt-6 pb-10 text-white relative"
        style={{ background: STORE.primary }}
      >
        <button
          aria-label="Menu"
          className="h-9 w-9 flex items-center justify-center -ml-1"
        >
          <MenuIcon />
        </button>
        <h1 className="mt-2 text-[34px] leading-[1.1] font-bold tracking-tight">
          Thanks for delivering<br />with Uber Eats!
        </h1>
      </div>

      {/* ── Pass body — overlaps the blue header ─────────────────── */}
      <div className="px-4 -mt-6 pb-10 relative z-10">
        {/* Illustration card — uses the real Spark-style artwork */}
        <div className="rounded-t-2xl overflow-hidden">
          <Image
            src="/illustration/exit-pass-art.png"
            alt=""
            width={920}
            height={280}
            priority
            className="w-full h-auto block"
          />
        </div>

        {/* White Exit Pass details card — joined to illustration */}
        <section
          className="rounded-b-2xl bg-white shadow-xl px-5 pt-5 pb-6 text-gray-900 border-t border-gray-100"
          style={scanned ? { boxShadow: "0 0 0 4px #10b981, 0 30px 60px rgba(0,0,0,0.25)" } : undefined}
        >
          {/* Pills row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-[18px] font-bold italic"
                style={{ color: "#0AA0BC" }}
              >
                Exit Pass
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-md border-2 px-2 py-0.5 text-[12px] font-bold"
                style={{ borderColor: "#10b981", color: "#10b981" }}
              >
                <CheckTiny /> Prepaid Delivery
              </span>
            </div>
            <div className="text-right text-sm text-gray-500 pt-1.5">{datePart}</div>
          </div>

          {/* Driver / Customer columns */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[12px] text-gray-400 font-medium">Driver</div>
              <div className="font-extrabold text-gray-900 truncate text-lg">{driverName}</div>
            </div>
            <div className="text-right">
              <div className="text-[12px] text-gray-400 font-medium">Customer</div>
              <div className="font-extrabold text-gray-900 truncate text-lg">{customer}</div>
            </div>
          </div>

          {/* Total / Items columns */}
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <span className="text-[15px] text-gray-400 font-medium mr-2">Total</span>
              <span className="text-[15px] text-gray-400 font-medium">$</span>
              <span className="ml-1 text-[22px] font-bold tabular-nums text-gray-900">{total.toFixed(2)}</span>
            </div>
            <div className="text-right">
              <span className="text-[15px] text-gray-700 font-medium">{itemsCount} items</span>
            </div>
          </div>

          {/* Items breakdown — small list of what's in the cart */}
          {items && items.length > 0 && (
            <div className="mt-5">
              <div className="text-[11px] uppercase tracking-widest text-gray-400 font-bold mb-1.5">
                In this order
              </div>
              <ul className="rounded-xl bg-gray-50 divide-y divide-gray-100 overflow-hidden">
                {items.slice(0, 4).map((it) => (
                  <li key={it.id} className="px-3 py-2 flex items-baseline gap-2">
                    <span className="text-gray-400 text-xs font-mono tabular-nums shrink-0">×{it.qty}</span>
                    <span className="flex-1 text-sm text-gray-800 truncate">{it.name}</span>
                    <span className="text-sm font-bold text-gray-900 tabular-nums shrink-0">
                      ${(it.price * it.qty).toFixed(2)}
                    </span>
                  </li>
                ))}
                {items.length > 4 && (
                  <li className="px-3 py-2 text-xs text-gray-500 text-center bg-gray-100">
                    + {items.length - 4} more
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Barcode — large, no extra chrome */}
          <div className="mt-5 rounded-lg border border-gray-200 p-3 flex justify-center">
            <svg ref={barRef} className="w-full max-w-[360px] h-auto" aria-hidden />
          </div>

          {/* Scan detection strip — checkout mode only */}
          {checkout && !scanned && (
            <div className="mt-4">
              {!scanArmed && !scanError && (
                <button
                  type="button"
                  onClick={() => { setScanError(null); setScanArmed(true); }}
                  className="w-full rounded-xl py-3 text-sm font-bold tracking-wide text-white transition-colors"
                  style={{ background: STORE.primary }}
                >
                  Enable scan detection
                </button>
              )}
              {scanArmed && !scanError && (
                <div className="rounded-xl bg-emerald-50 px-4 py-3 flex items-center gap-2.5 text-sm font-bold text-emerald-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-emerald-500"
                    style={{ animation: "ping-soft 1.2s ease-out infinite" }}
                  />
                  Scan detection armed — hold scanner over the screen
                </div>
              )}
              {scanError && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                  {scanError}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── View Order Summary CTA — sits outside the card ─────── */}
        <button
          type="button"
          className="mt-5 w-full rounded-xl py-4 text-white text-lg font-bold transition-colors"
          style={{ background: STORE.primary }}
        >
          View Order Summary
        </button>

        {/* ── Scan fallback / leave button — low-key below CTA ───── */}
        {checkout ? (
          <button
            type="button"
            onClick={manualScan}
            disabled={scanned}
            className="mt-3 w-full py-2.5 text-sm font-bold tracking-wide transition-colors"
            style={{ color: scanned ? "#10b981" : "#6b7280" }}
          >
            {scanned ? "SCANNED ✓ — HEADING TO DROP-OFF" : "Mark as scanned manually"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => { playBeep(); onLeave(); }}
            className="mt-3 w-full py-2.5 text-sm font-bold text-gray-500"
          >
            I&apos;ve left the store
          </button>
        )}

        <div className="mt-2 text-center text-[10px] text-gray-400 tracking-widest font-bold">
          PASS #{certId}
        </div>
      </div>

      {/* Tiny visible preview keeps iOS Safari from pausing the stream
          ("display: none" videos are paused on iOS). Hidden on desktop
          via tiny opacity + corner placement. */}
      {checkout && scanArmed && (
        <video
          ref={videoRef}
          playsInline
          muted
          className="fixed bottom-2 right-2 w-12 h-9 rounded object-cover bg-black opacity-30 z-50 pointer-events-none"
          style={{ transform: "scaleX(-1)" }}
        />
      )}
      {checkout && !scanArmed && (
        <video ref={videoRef} playsInline muted className="hidden" />
      )}
      {checkout && <canvas ref={canvasRef} className="hidden" />}

      <style>{`
        @keyframes ping-soft {
          0%   { transform: scale(1);   opacity: 1; }
          70%  { transform: scale(2.2); opacity: 0; }
          100% { transform: scale(2.4); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/* ── Tiny presentational helpers ─────────────────────────────────── */

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

function CheckTiny() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

