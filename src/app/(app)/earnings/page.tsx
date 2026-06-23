"use client";

import { getStore } from "@/lib/storeConfig";

/**
 * Earnings dashboard. Navy hero header with the week range, white
 * card for the weekly total + lifetime pill + weekday axis, a
 * breakdown card with delivery fees/tips/total, and a recent
 * deliveries card that shows an empty $ state when none yet.
 */
const NAVY     = "#0F1E3D";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAILY    = [0, 0, 0, 0, 0, 0, 0];
const WEEKLY   = DAILY.reduce((s, n) => s + n, 0);
const LIFETIME = 0;
const DELIVERIES_WEEK = 0;

export default function EarningsPage() {
  const STORE  = getStore();
  const maxDay = Math.max(...DAILY, 1);
  const range  = weekRange();

  return (
    <main className="min-h-dvh bg-gray-100">
      {/* Navy header */}
      <header className="px-5 pt-6 pb-8 text-white" style={{ background: NAVY }}>
        <h1 className="text-3xl font-extrabold tracking-tight">Earnings</h1>
        <div className="text-sm text-white/70 mt-1">{range}</div>
      </header>

      <div className="-mt-5 px-5 pb-6 space-y-4">
        {/* This week card */}
        <section className="rounded-2xl bg-white shadow-card p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400">This week</div>
              <div className="text-4xl font-extrabold tabular-nums leading-none mt-1">
                ${WEEKLY.toFixed(2)}
              </div>
              <div className="text-sm text-gray-500 mt-1">{DELIVERIES_WEEK} deliveries</div>
            </div>
            <div
              className="rounded-xl px-4 py-2 text-right"
              style={{ background: `${STORE.primary}1a` }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Lifetime</div>
              <div className="text-xl font-extrabold tabular-nums" style={{ color: STORE.primary }}>
                ${LIFETIME.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Weekday axis */}
          <div className="mt-5">
            <div className="flex items-end justify-between gap-2 h-24">
              {DAILY.map((amt, i) => {
                const h = amt === 0 ? 4 : Math.round((amt / maxDay) * 100);
                return (
                  <div key={i} className="flex flex-col items-center gap-1 flex-1">
                    <div
                      className="w-full rounded-t"
                      style={{ height: `${h}%`, background: amt === 0 ? "#e5e7eb" : STORE.primary }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-gray-500 font-bold">
              {WEEKDAYS.map((d) => (
                <span key={d} className="flex-1 text-center">{d}</span>
              ))}
            </div>
          </div>
        </section>

        {/* Breakdown */}
        <section className="rounded-2xl bg-white shadow-card overflow-hidden">
          <div className="px-5 pt-4 text-[11px] font-bold uppercase tracking-widest text-gray-400">
            Earnings Breakdown
          </div>
          <div className="p-5 pt-3 divide-y divide-gray-100">
            <Row label="Delivery fees" amount={0} />
            <Row label={<>Tips <InfoMini /></>} amount={0} />
            <Row label="Total"        amount={0} highlight={STORE.primary} bold />
          </div>
        </section>

        {/* Recent deliveries */}
        <section>
          <div className="px-1 mb-2 text-[11px] font-bold uppercase tracking-widest text-gray-400">
            Recent Deliveries
          </div>
          <div className="rounded-2xl bg-white shadow-card p-10 text-center">
            <div className="mx-auto h-14 w-14 rounded-full bg-gray-100 flex items-center justify-center text-gray-300 text-3xl font-bold">
              $
            </div>
            <div className="mt-3 font-bold text-gray-500">No deliveries yet</div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Row({ label, amount, bold, highlight }: { label: React.ReactNode; amount: number; bold?: boolean; highlight?: string }) {
  return (
    <div className="flex items-baseline justify-between py-3">
      <span className={`text-sm inline-flex items-center gap-1 ${bold ? "font-bold text-gray-900" : "text-gray-600"}`}>{label}</span>
      <span
        className="tabular-nums text-base"
        style={{ color: highlight, fontWeight: bold ? 800 : 700 }}
      >
        ${amount.toFixed(2)}
      </span>
    </div>
  );
}

function InfoMini() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

/** Mon → Sun window covering today, formatted "Jun 15 – Jun 21, 2026". */
function weekRange(): string {
  const now    = new Date();
  const dow    = (now.getDay() + 6) % 7; // 0=Mon..6=Sun
  const monday = new Date(now); monday.setDate(now.getDate() - dow);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${fmt(monday)} – ${fmt(sunday)}, ${sunday.getFullYear()}`;
}
