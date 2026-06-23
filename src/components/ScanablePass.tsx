"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { getStore } from "@/lib/storeConfig";
import { playBeep } from "@/lib/scanSound";

/**
 * "Show this barcode to the store" pane. The driver holds the phone
 * face-up; the store associate brings a scanner over it. We use the
 * **front-facing camera** as a proximity sensor:
 *
 *   1. Open the front cam at low resolution.
 *   2. Show a tiny preview tile so the user sees the camera is alive
 *      (and iOS Safari keeps the stream playing — display:none would
 *      pause it).
 *   3. Calibrate a 1s baseline of average brightness + red ratio.
 *   4. Sample frames at ~15 fps in a rAF loop.
 *   5. Fire when ANY of these signals trip:
 *        - brightness drops below 70% of baseline (shadow)
 *        - red-channel ratio spikes 0.20 above baseline (red LED)
 *        - 3-frame brightness drop > 40% (sudden cover)
 *   6. On fire: play the scan-sound beep, flash green, advance.
 *
 * Camera permission denied -> the manual "I was scanned" button still
 * always works.
 */
interface Props {
  code:        string;
  onScanned:   () => void;
}

interface Stats {
  brightness: number;
  redRatio:   number;
  baseline:   number;
  baselineR:  number;
}

export default function ScanablePass({ code, onScanned }: Props) {
  const STORE     = getStore();
  const barRef    = useRef<SVGSVGElement | null>(null);
  const videoRef  = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hit,      setHit]      = useState(false);
  const [watching, setWatching] = useState(false);
  const [error,    setError]    = useState<string | null>(null);
  const [stats,    setStats]    = useState<Stats | null>(null);
  // iOS Safari refuses getUserMedia from a non-user-gesture context;
  // gate startup behind an explicit tap so the prompt + stream always
  // come up reliably on phones.
  const [enabled,  setEnabled]  = useState(false);

  // Render the barcode once on mount + whenever the code changes.
  useEffect(() => {
    if (!barRef.current) return;
    try {
      JsBarcode(barRef.current, code, {
        format:       "CODE128",
        lineColor:    "#0a0a0a",
        background:   "#ffffff",
        width:        3,
        height:       140,
        displayValue: false,
        margin:       0,
      });
    } catch {/* ignore */}
  }, [code]);

  // ── Proximity detection via front camera ─────────────────────────
  useEffect(() => {
    if (!enabled) return;            // wait for the user-gesture button tap
    let alive       = true;
    let stream:     MediaStream | null = null;
    let raf         = 0;
    const recent: number[]    = [];
    const recentRed: number[] = [];
    let baselineBrightness    = 0;
    let baselineRedRatio      = 1;
    let calibratedAt          = 0;

    /** iOS Safari throws OverconstrainedError ("Invalid constraint")
     *  even on plain {video:true} in some PWA contexts. Try every
     *  shape of call from most-specific to most-permissive; first one
     *  that resolves wins. */
    async function openCamera(): Promise<MediaStream> {
      const tries: MediaStreamConstraints[] = [
        { video: { facingMode: { ideal: "user" } }, audio: false },
        { video: { facingMode: "user" },             audio: false },
        { video: true,                               audio: false },
        { video: true },                             // last-ditch
      ];
      let lastErr: unknown = null;
      for (const c of tries) {
        try {
          return await navigator.mediaDevices.getUserMedia(c);
        } catch (e) {
          lastErr = e;
        }
      }
      throw lastErr ?? new Error("Camera unavailable");
    }

    async function start() {
      try {
        stream = await openCamera();
        if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = videoRef.current!;
        v.srcObject = stream;
        // iOS Safari NEEDS muted+playsInline before play; setting via
        // attributes guarantees both before the async play() resolves.
        v.muted       = true;
        v.playsInline = true;
        await v.play().catch((e) => {
          throw new Error(`video.play() failed: ${e.message ?? e}`);
        });
        setWatching(true);

        const canvas = canvasRef.current!;
        canvas.width  = 32;
        canvas.height = 24;
        const cctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!cctx) throw new Error("2d context unavailable");

        const startedAt = performance.now();

        const tick = () => {
          if (!alive || hit) return;

          // If the video hasn't produced a frame yet, skip — drawing
          // from a 0-width video paints nothing and ruins calibration.
          if (v.videoWidth === 0 || v.videoHeight === 0) {
            raf = requestAnimationFrame(tick);
            return;
          }

          cctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const img = cctx.getImageData(0, 0, canvas.width, canvas.height).data;

          let r = 0, g = 0, b = 0;
          const pixelCount = img.length / 4;
          for (let i = 0; i < img.length; i += 4) {
            r += img[i];
            g += img[i + 1];
            b += img[i + 2];
          }
          const avgR = r / pixelCount;
          const avgG = g / pixelCount;
          const avgB = b / pixelCount;
          const brightness = (avgR + avgG + avgB) / 3;
          const redRatio   = avgR / Math.max(1, (avgG + avgB) / 2);

          recent.push(brightness);    if (recent.length    > 30) recent.shift();
          recentRed.push(redRatio);   if (recentRed.length > 30) recentRed.shift();

          // Calibrate over the first ~1.2 seconds of valid frames.
          if (performance.now() - startedAt < 1200) {
            setStats({
              brightness:  Math.round(brightness),
              redRatio:    Number(redRatio.toFixed(2)),
              baseline:    0,
              baselineR:   0,
            });
            raf = requestAnimationFrame(tick);
            return;
          }
          if (!calibratedAt) {
            baselineBrightness = recent.reduce((s, v) => s + v, 0) / recent.length;
            baselineRedRatio   = recentRed.reduce((s, v) => s + v, 0) / recentRed.length;
            calibratedAt = performance.now();
          }

          setStats({
            brightness:  Math.round(brightness),
            redRatio:    Number(redRatio.toFixed(2)),
            baseline:    Math.round(baselineBrightness),
            baselineR:   Number(baselineRedRatio.toFixed(2)),
          });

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
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const name = (e as any)?.name ?? "Unknown";
        const msg  = (e as Error)?.message ?? String(e);
        // Always include the error name so we can debug iOS-specific
        // failures by reading the on-screen message.
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setError(`Camera permission denied (${name}) — use the manual button.`);
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setError(`No camera on this device (${name}) — use the manual button.`);
        } else {
          setError(`${name}: ${msg}`);
        }
        setWatching(false);
      }
    }

    function fire() {
      if (!alive) return;
      alive = false;
      setHit(true);
      playBeep();
      setTimeout(onScanned, 1400);
    }

    start();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onScanned, hit, enabled]);

  function manualFire() {
    if (hit) return;
    setHit(true);
    playBeep();
    setTimeout(onScanned, 1400);
  }

  return (
    <section className="rounded-2xl bg-white shadow-card overflow-hidden">
      {/* Tiny visible preview — keeps iOS Safari happy AND lets the user
          see that the camera's actually streaming. Stays out of the way
          in the top-right corner of the header strip. */}
      <header
        className="px-5 py-3 flex items-center gap-2 text-sm font-bold transition-colors"
        style={{
          background: hit ? "#d1fae5" : `${STORE.primary}10`,
          color:      hit ? "#065f46" : STORE.primary,
        }}
      >
        <ScanIcon /> <span className="flex-1">{hit ? "Scan confirmed" : "Show this to the store associate"}</span>
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-12 h-9 rounded object-cover bg-black"
          style={{ transform: "scaleX(-1)" }}
        />
      </header>

      <canvas ref={canvasRef} className="hidden" />

      <div className="p-5 space-y-4">
        {/* Barcode */}
        <div className="rounded-xl border-2 p-4 transition-colors"
             style={{ borderColor: hit ? "#10b981" : "#e5e7eb" }}>
          <div className="flex justify-center">
            <svg ref={barRef} className="w-full max-w-[360px] h-auto" aria-hidden />
          </div>
          <div className="mt-2 text-center text-xs font-mono tracking-widest text-gray-500">
            {code}
          </div>
        </div>

        {/* Status / enable */}
        {!enabled && !hit ? (
          <button
            type="button"
            onClick={() => setEnabled(true)}
            className="w-full rounded-2xl py-3.5 font-bold text-white"
            style={{ background: STORE.primary }}
          >
            Enable scan detection
          </button>
        ) : (
          <div className="rounded-xl px-4 py-3 text-center text-sm font-bold"
               style={{
                 background: hit ? "#d1fae5" : error ? "#fee2e2" : "#f3f4f6",
                 color:      hit ? "#065f46" : error ? "#991b1b" : "#374151",
               }}>
            {hit ? (
              <span className="inline-flex items-center gap-2">
                <CheckCircle /> Scanned — moving on
              </span>
            ) : error ? (
              <span>{error}</span>
            ) : watching ? (
              <span className="inline-flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: STORE.primary, animation: "ping-soft 1.2s ease-out infinite" }}
                />
                Cover the camera or hold a scanner over the screen
              </span>
            ) : (
              <span className="text-gray-500">Starting camera…</span>
            )}
          </div>
        )}

        {/* Live diagnostic strip — visible only while watching so the
            user can confirm the camera is producing data. */}
        {watching && stats && !hit && (
          <div className="rounded-xl bg-gray-50 px-4 py-2 flex items-center justify-between gap-3 text-[10px] font-mono uppercase tracking-widest text-gray-500">
            <span>BR {stats.brightness}{stats.baseline ? ` / ${stats.baseline}` : ""}</span>
            <span>RED {stats.redRatio}{stats.baselineR ? ` / ${stats.baselineR}` : ""}</span>
            <span style={{ color: STORE.primary }}>
              {stats.baseline === 0 ? "CALIBRATING" : "ARMED"}
            </span>
          </div>
        )}

        {/* Manual confirm — always usable */}
        <button
          type="button"
          onClick={manualFire}
          disabled={hit}
          className="w-full rounded-2xl py-3.5 font-bold text-white transition-colors"
          style={{ background: hit ? "#10b981" : STORE.primary }}
        >
          {hit ? "Scanned ✓" : "I was scanned"}
        </button>
      </div>

      <style>{`
        @keyframes ping-soft {
          0%   { transform: scale(1);   opacity: 1;   }
          70%  { transform: scale(2.2); opacity: 0;   }
          100% { transform: scale(2.4); opacity: 0;   }
        }
      `}</style>
    </section>
  );
}

function ScanIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <path d="M7 8v8M11 8v8M15 8v8M19 8v8" />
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
