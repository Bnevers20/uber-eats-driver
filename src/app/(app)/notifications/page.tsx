"use client";

import { useState } from "react";
import { getStore } from "@/lib/storeConfig";

interface Alert {
  key:    string;
  title:  string;
  blurb:  string;
  on:     boolean;
}

/**
 * Manage alerts. The original Walmart Spark surface 404'd here per the
 * brief, so this is a fresh build.
 *
 * Local-state toggles only; wire to a real /api/notifications endpoint
 * + Supabase row when push subscriptions get added.
 */
const DEFAULT_ALERTS: Alert[] = [
  { key: "new_offers",   title: "New offers",        blurb: "Get pinged the moment a trip pops in your area.", on: true  },
  { key: "high_value",   title: "High-value offers", blurb: "Only alert me for fares above $20 total.",         on: true  },
  { key: "tips_arrived", title: "Tip received",      blurb: "When a customer tips after delivery.",             on: true  },
  { key: "weekly_summary", title: "Weekly summary",  blurb: "Sunday recap of earnings + miles.",                on: false },
  { key: "shift_reminder", title: "Shift reminder",  blurb: "Heads-up 15 min before scheduled blocks.",         on: true  },
  { key: "promo",        title: "Promos + bonuses",  blurb: "Special incentives, surge windows, referrals.",    on: false },
];

export default function NotificationsPage() {
  const STORE = getStore();
  const [alerts, setAlerts] = useState(DEFAULT_ALERTS);

  function toggle(key: string) {
    setAlerts((arr) => arr.map((a) => (a.key === key ? { ...a, on: !a.on } : a)));
  }

  return (
    <main className="max-w-md mx-auto px-4 pt-6 space-y-5">
      <header>
        <div className="text-[10px] uppercase tracking-widest text-gray-400">{STORE.name} {STORE.flow}</div>
        <h1 className="text-2xl font-bold mt-1">Alerts</h1>
        <p className="text-sm text-gray-500 mt-1">
          Pick what wakes your phone. Everything else stays quiet.
        </p>
      </header>

      <ul className="space-y-3">
        {alerts.map((a) => (
          <li key={a.key} className="rounded-2xl bg-white p-4 shadow-card flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-gray-800">{a.title}</div>
              <div className="text-xs text-gray-500 mt-0.5">{a.blurb}</div>
            </div>
            <button
              type="button"
              onClick={() => toggle(a.key)}
              aria-pressed={a.on}
              className="relative w-11 h-6 rounded-full transition-colors shrink-0"
              style={{ background: a.on ? STORE.primary : "#d1d5db" }}
            >
              <span
                className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
                style={{ transform: a.on ? "translateX(20px)" : "translateX(0)" }}
              />
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
