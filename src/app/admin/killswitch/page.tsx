"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SPARK_BRAND } from "@/lib/sparkBrand";

/**
 * Kill-switch admin. Bookmark this URL with `?token=YOURSECRET` and
 * tap one button to flip the app on / off. Reads + writes the flag
 * in Upstash via /api/admin/killswitch — propagates within ~1-2s.
 *
 *   https://instacart-three.vercel.app/admin/killswitch?token=YOURSECRET
 */
export default function KillswitchAdminPage() {
  return (
    <Suspense fallback={<Shell><div className="py-12 text-center text-gray-400 text-sm font-bold">Loading…</div></Shell>}>
      <KillswitchAdmin />
    </Suspense>
  );
}

function KillswitchAdmin() {
  const sp = useSearchParams();
  const token = sp?.get("token") ?? "";
  const [killed, setKilled] = useState<boolean | null>(null);
  const [upstash, setUpstash] = useState<boolean>(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    if (!token) { setErr("Add ?token=<KILLSWITCH_SECRET> to the URL."); return; }
    const r = await fetch(`/api/admin/killswitch?token=${encodeURIComponent(token)}`);
    if (r.status === 401) { setErr("Wrong token."); return; }
    if (!r.ok)          { setErr("Couldn't load state."); return; }
    const j = await r.json();
    setKilled(j.killed);
    setUpstash(j.upstashConfigured);
  }
  useEffect(() => { void load(); }, [token]);

  async function flip(next: boolean) {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/admin/killswitch?token=${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ killed: next }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setErr(j.error ?? `request failed (${r.status})`);
      } else {
        setKilled(next);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      {err && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm font-bold px-4 py-3">
          {err}
        </div>
      )}

      {killed === null ? (
        <div className="py-12 text-center text-gray-400 text-sm font-bold">Loading…</div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-gray-400 font-bold">Status</div>
              <div className="text-xl font-extrabold mt-0.5" style={{ color: killed ? "#dc2626" : "#16a34a" }}>
                {killed ? "OFFLINE" : "LIVE"}
              </div>
            </div>
            <div
              className="h-12 w-12 rounded-full flex items-center justify-center"
              style={{ background: killed ? "#fee2e2" : "#dcfce7", color: killed ? "#dc2626" : "#16a34a" }}
            >
              {killed ? <PauseIcon /> : <PlayIcon />}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={busy || killed === false}
              onClick={() => flip(false)}
              className="rounded-xl py-4 text-sm font-bold uppercase tracking-widest text-white disabled:opacity-40 transition-colors"
              style={{ background: "#16a34a" }}
            >
              Turn ON
            </button>
            <button
              type="button"
              disabled={busy || killed === true}
              onClick={() => flip(true)}
              className="rounded-xl py-4 text-sm font-bold uppercase tracking-widest text-white disabled:opacity-40 transition-colors"
              style={{ background: "#dc2626" }}
            >
              Turn OFF
            </button>
          </div>

          {!upstash && (
            <div className="mt-5 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-xs px-4 py-3">
              Upstash not configured — flip is read-only.
              Set <code className="font-mono">UPSTASH_REDIS_REST_URL</code> +{" "}
              <code className="font-mono">UPSTASH_REDIS_REST_TOKEN</code> on Vercel to enable instant flips.
            </div>
          )}
        </>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh px-5 py-12" style={{ background: SPARK_BRAND.primary }}>
      <div className="mx-auto max-w-md">
        <header className="text-center text-white mb-8">
          <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill={SPARK_BRAND.accent} aria-hidden>
              <polygon points="14,2 4,14 11,14 9,22 20,10 13,10 14,2" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Spark Driver · Killswitch</h1>
          <p className="mt-1 text-sm text-white/70">
            Flip the app on or off in real time.
          </p>
        </header>
        <section className="rounded-2xl bg-white shadow-2xl p-6">{children}</section>
        <p className="text-center text-[11px] text-white/50 mt-6">
          Changes propagate within ~2s. Refresh the app once to confirm.
        </p>
      </div>
    </main>
  );
}

function PlayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <polygon points="6,4 20,12 6,20" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}
