"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getStore } from "@/lib/storeConfig";
import { getSupabase } from "@/lib/supabase";
import { useDriverProfile } from "@/lib/driverProfile";

/**
 * "Profile" surface. Navy hero with the driver avatar + name + rating
 * line, two side-by-side stat cards, then a settings list and a Sign
 * Out destructive action.
 */
const NAVY = "#0F1E3D";

export default function MorePage() {
  const STORE  = getStore();
  const router = useRouter();
  const { profile: me, setName, setEmail } = useDriverProfile();
  const [editing, setEditing] = useState(false);
  const [draftName,  setDraftName ] = useState(me.username ?? "");
  const [draftEmail, setDraftEmail] = useState(me.email    ?? "");

  function startEdit() {
    setDraftName(me.username ?? "");
    setDraftEmail(me.email   ?? "");
    setEditing(true);
  }
  function saveEdit() {
    setName(draftName);
    setEmail(draftEmail);
    setEditing(false);
  }

  async function signOut() {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    router.replace("/signup");
  }

  return (
    <main className="min-h-dvh bg-gray-100">
      {/* ── Navy avatar header ── */}
      <header className="px-5 pt-6 pb-8 text-white" style={{ background: NAVY }}>
        <div className="flex items-center gap-4">
          <div
            className="h-16 w-16 rounded-full flex items-center justify-center text-2xl font-extrabold text-white shadow-md"
            style={{ background: STORE.primary, boxShadow: `0 0 0 4px ${STORE.primary}33` }}
          >
            {(me.username ?? "D").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xl font-extrabold truncate">{me.username ?? "Driver"}</div>
            <div className="text-sm text-white/70 truncate">{me.email ?? ""}</div>
            <div className="mt-1 flex items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <StarTiny /> {me.rating.toFixed(1)}
              </span>
              <span className="text-white/60">·  {me.total_deliveries} deliveries</span>
            </div>
          </div>
          <button
            type="button"
            onClick={startEdit}
            className="shrink-0 h-9 w-9 rounded-full bg-white/15 flex items-center justify-center"
            aria-label="Edit driver info"
          >
            <PencilIcon />
          </button>
        </div>
      </header>

      <div className="-mt-5 px-5 pb-6 space-y-4">
        {/* Stat row */}
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Total Deliveries" value={me.total_deliveries.toString()} color={STORE.primary} />
          <StatCard label="Driver Rating"    value={me.rating.toFixed(1)}            color="#f59e0b" />
        </div>

        {/* Link list */}
        <ul className="rounded-2xl bg-white shadow-card overflow-hidden divide-y divide-gray-100">
          <LinkRow
            icon={<BellIcon />}
            iconBg={`${STORE.primary}1a`}
            iconColor={STORE.primary}
            label="Notifications"
            hint="Manage alerts"
          />
          <LinkRow
            icon={<ShieldIcon />}
            iconBg={`${STORE.primary}1a`}
            iconColor={STORE.primary}
            label="Account & Safety"
            hint="Password, security"
          />
          <LinkRow
            icon={<HelpIcon />}
            iconBg={`${STORE.primary}1a`}
            iconColor={STORE.primary}
            label="Help Center"
            hint="FAQs, support"
          />
        </ul>

        {/* Sign out */}
        <button
          type="button"
          onClick={signOut}
          className="w-full rounded-2xl bg-white shadow-card py-4 flex items-center gap-3 px-5 text-left"
        >
          <div className="h-10 w-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center">
            <LogoutIcon />
          </div>
          <span className="font-bold text-red-500">Sign Out</span>
        </button>
      </div>

      {/* ── Edit driver-info bottom sheet ── */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end"
          onClick={() => setEditing(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white shadow-2xl pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-2.5 flex justify-center">
              <span className="h-1.5 w-12 rounded-full bg-gray-300" />
            </div>
            <header className="px-5 pt-3 pb-2 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Driver Info</div>
                <div className="font-extrabold text-gray-900">Edit your profile</div>
              </div>
            </header>
            <div className="px-5 pt-2 space-y-3">
              <Field
                label="Driver name"
                value={draftName}
                onChange={setDraftName}
                placeholder="Driver name"
                autoFocus
              />
              <Field
                label="Email"
                value={draftEmail}
                onChange={setDraftEmail}
                placeholder="driver@example.com"
                type="email"
              />
            </div>
            <div className="px-5 pt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-full bg-gray-100 py-3.5 text-sm font-bold uppercase tracking-widest text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="rounded-full py-3.5 text-sm font-bold uppercase tracking-widest text-white"
                style={{ background: STORE.primary }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Field({
  label, value, onChange, placeholder, autoFocus, type = "text",
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; autoFocus?: boolean; type?: string;
}) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">{label}</span>
      <input
        type={type}
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--store-primary)] focus:border-[var(--store-primary)]"
      />
    </label>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-2xl bg-white shadow-card p-5 text-center">
      <div className="text-3xl font-extrabold tabular-nums" style={{ color }}>{value}</div>
      <div className="mt-1 text-sm font-bold text-gray-600">{label}</div>
    </div>
  );
}

function LinkRow({ icon, iconBg, iconColor, label, hint }: {
  icon: React.ReactNode; iconBg: string; iconColor: string; label: string; hint: string;
}) {
  return (
    <li>
      <button type="button" className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className="shrink-0 h-10 w-10 rounded-xl flex items-center justify-center"
            style={{ background: iconBg, color: iconColor }}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-gray-900">{label}</div>
            <div className="text-sm text-gray-500">{hint}</div>
          </div>
        </div>
        <ChevronRight />
      </button>
    </li>
  );
}

/* ── Icons ───────────────────────────────────────────────────────── */

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  );
}
function StarTiny() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <polygon points="12,2 14.9,8.5 22,9.3 16.7,14 18.2,21 12,17.3 5.8,21 7.3,14 2,9.3 9.1,8.5" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9z" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}
function HelpIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M9.1 9a3 3 0 1 1 5.8 1c0 2-3 2-3 4" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
function LogoutIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
