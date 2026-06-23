"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { SPARK_BRAND } from "@/lib/sparkBrand";
import { STORES } from "@/lib/storeConfig";

/**
 * Admin tracking dashboard. Token-gated by KILLSWITCH_SECRET (same
 * secret as /admin/killswitch — bookmark either with ?token=...).
 *
 * Shows a live Leaflet map with one pin per session active in the
 * last 30 minutes. Pins are coloured by the partner the driver is
 * shopping at — Walmart blue, Home Depot orange, Hibbett navy, etc.
 * Hover a pin to see driver name, city, current trip step.
 *
 * Driver never sees this page; the kill-switch middleware leaves
 * /admin/* paths reachable even when the app is paused.
 */

const TrackingMap = dynamic(() => import("@/components/TrackingMap"), {
  ssr: false,
  loading: () => <div className="h-[60vh] rounded-2xl bg-gray-100 animate-pulse" />,
});

interface Ping {
  sessionId:  string;
  coords:     [number, number];
  city:       string | null;
  partner:    string | null;
  tripId:     string | null;
  step:       number | null;
  driverName: string | null;
  ts:         number;
}

export default function AdminTrackingPage() {
  return (
    <Suspense fallback={null}>
      <AdminTracking />
    </Suspense>
  );
}

function AdminTracking() {
  const sp = useSearchParams();
  const token = sp?.get("token") ?? "";
  const [pings, setPings] = useState<Ping[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    if (!token) { setErr("Add ?token=<KILLSWITCH_SECRET> to the URL."); return; }
    const r = await fetch(`/api/admin/tracking?token=${encodeURIComponent(token)}&window=1800`, { cache: "no-store" });
    if (r.status === 401) { setErr("Wrong token."); return; }
    if (!r.ok)          { setErr("Couldn't load."); return; }
    const j = await r.json();
    if (!j.ok) { setErr(j.error ?? "couldn't load"); return; }
    setErr(null);
    setPings(j.pings);
  }
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 15_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <main className="min-h-dvh px-5 py-8 bg-gray-50">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center text-white" style={{ background: SPARK_BRAND.primary }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill={SPARK_BRAND.accent} aria-hidden>
                <polygon points="14,2 4,14 11,14 9,22 20,10 13,10 14,2" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Spark Tracking</h1>
              <p className="text-xs text-gray-500">
                Sessions active in the last 30 minutes · auto-refresh every 15s
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-widest text-gray-400 font-bold">Active</div>
            <div className="text-3xl font-extrabold tabular-nums">{pings?.length ?? 0}</div>
          </div>
        </header>

        {err && (
          <div className="mb-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm font-bold px-4 py-3">
            {err}
          </div>
        )}

        <section className="rounded-2xl bg-white shadow-card overflow-hidden">
          <TrackingMap pings={pings ?? []} />
        </section>

        <section className="mt-6 rounded-2xl bg-white shadow-card overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 text-[11px] uppercase tracking-widest font-bold text-gray-500">
            Active drivers
          </div>
          {pings === null && (
            <div className="px-4 py-8 text-center text-sm text-gray-400">Loading…</div>
          )}
          {pings && pings.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-gray-400">No active sessions in the last 30 min.</div>
          )}
          <ul className="divide-y divide-gray-100">
            {pings?.map((p) => {
              const partnerCfg = p.partner
                ? (STORES as Record<string, (typeof STORES)[keyof typeof STORES] | undefined>)[p.partner]
                : undefined;
              const partnerName  = partnerCfg?.name  ?? "—";
              const partnerColor = partnerCfg?.primary ?? "#6b7280";
              return (
                <li key={p.sessionId} className="px-4 py-3 flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full shrink-0" style={{ background: partnerColor }} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate">
                      {p.driverName ?? p.sessionId}
                    </div>
                    <div className="text-xs text-gray-500 truncate">
                      {partnerName}
                      {p.step !== null && ` · step ${p.step}`}
                      {p.city && ` · ${p.city}`}
                    </div>
                  </div>
                  <div className="text-[11px] text-gray-400 tabular-nums">{relative(p.ts)}</div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </main>
  );
}

function relative(ts: number): string {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}
