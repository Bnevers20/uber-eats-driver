"use client";

import { useState } from "react";
import { SPARK_BRAND } from "@/lib/sparkBrand";
import { listMockTrips } from "@/lib/mock";
import { useLoadTrips } from "@/lib/data";
import { useNearbyLabel } from "@/lib/useNearbyLabel";
import OfferCard from "@/components/OfferCard";

/**
 * Spark Driver home. Universal app chrome — no partner branding here;
 * each offer card carries its own retailer name + colour. Header is
 * the spark navy bar with the yellow lightning logo + "spark driver"
 * wordmark, Available status pill, and a tab row of Offers / Completed.
 */
export default function HomePage() {
  const { loaded }  = useLoadTrips();
  const nearby      = useNearbyLabel();
  const [tab, setTab] = useState<"offers" | "completed">("offers");
  const [tick, setTick] = useState(0);
  void tick;

  const all       = listMockTrips();
  const offers    = all.filter((t) => t.status === "available");
  const completed = all.filter((t) => t.status === "completed");
  const shown     = tab === "offers" ? offers : completed;

  return (
    <main
      className="min-h-dvh -mt-0"
      style={{ background: SPARK_BRAND.primary }}
    >
      {/* ── Chrome bar ─────────────────────────────────────────── */}
      <header className="px-5 pt-6 pb-2 flex items-center justify-between text-white">
        <div className="flex items-center gap-2">
          <SparkBolt />
          <div className="text-xl font-extrabold tracking-tight">
            {SPARK_BRAND.wordmark} <span className="text-white/60 font-bold">{SPARK_BRAND.wordmarkSub}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-white rounded-full px-3 py-1.5 text-xs font-bold" style={{ color: SPARK_BRAND.primary }}>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Available
          </div>
          <button className="h-9 w-9 rounded-full bg-white/15 flex items-center justify-center">
            <BellIcon />
          </button>
        </div>
      </header>

      {/* ── Location pill ─────────────────────────────────────── */}
      <div className="px-5 pt-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
          <PinDotIcon />
          {nearby.status === "loading" && "Locating…"}
          {nearby.status === "denied" && "Location off — demo area"}
          {nearby.status === "unavail" && "Location unavailable"}
          {nearby.status === "ok" && (nearby.city ? `Near you · ${nearby.city}` : "Locating area…")}
        </div>
      </div>

      {/* ── Tabs ───────────────────────────────────────────────── */}
      <nav className="px-5 pt-4 grid grid-cols-2 text-sm font-bold">
        <TabButton active={tab === "offers"}    onClick={() => setTab("offers")}    label="Offers"    accent={SPARK_BRAND.accent} />
        <TabButton active={tab === "completed"} onClick={() => setTab("completed")} label="Completed" accent={SPARK_BRAND.accent} />
      </nav>

      {/* ── Card list / empty state ────────────────────────────── */}
      <section className="px-5 pt-5 pb-6 space-y-4">
        {!loaded ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-card">
            Loading offers…
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            label={tab === "offers" ? "No offers right now" : "Nothing completed yet"}
            sub={tab === "offers" ? "New offers will appear here" : "Your finished trips will show up here"}
          />
        ) : (
          shown.map((t) => (
            <OfferCard key={t.id} trip={t} onResolved={() => setTick((n) => n + 1)} />
          ))
        )}
      </section>
    </main>
  );
}

/* ── Pieces ─────────────────────────────────────────────────────── */

function TabButton({ active, onClick, label, accent }: {
  active: boolean; onClick: () => void; label: string; accent: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex flex-col items-center gap-2 py-2"
      style={{ color: active ? "#ffffff" : "rgba(255,255,255,0.6)" }}
    >
      <span>{label}</span>
      <span
        className="h-1 w-12 rounded-full transition-colors"
        style={{ background: active ? accent : "transparent" }}
      />
    </button>
  );
}

function EmptyState({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="pt-16 flex flex-col items-center text-center text-white">
      <div className="h-20 w-20 rounded-full bg-white/15 flex items-center justify-center mb-5">
        <StarIcon big />
      </div>
      <div className="text-2xl font-extrabold">{label}</div>
      <div className="mt-1 text-sm text-white/70">{sub}</div>
    </div>
  );
}

function StarIcon({ big }: { big?: boolean }) {
  const size = big ? 36 : 22;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <polygon points="12,2 14.9,8.5 22,9.3 16.7,14 18.2,21 12,17.3 5.8,21 7.3,14 2,9.3 9.1,8.5" />
    </svg>
  );
}
// The Uber Eats Driver mark — green lightning bolt on the chrome.
function SparkBolt() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
      <polygon points="14,2 4,14 11,14 9,22 20,10 13,10 14,2" fill={SPARK_BRAND.accent} />
    </svg>
  );
}
function PinDotIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 22s8-7 8-13a8 8 0 1 0-16 0c0 6 8 13 8 13z" />
      <circle cx="12" cy="9" r="2.5" fill="currentColor" stroke="none" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white" aria-hidden>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9z" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}
