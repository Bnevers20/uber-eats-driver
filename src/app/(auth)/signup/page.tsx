"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getStore } from "@/lib/storeConfig";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

/**
 * Spark-driver-style account creation:
 *   - centered primary-color icon tile
 *   - bold "Create your account" headline + soft subtitle
 *   - white card with Google button, OR divider, labeled fields with
 *     leading icons, big primary CTA
 *   - "Already have an account? Log in" prompt at the foot
 *
 * Falls back to a "mock mode" route to /verify when Supabase isn't
 * configured so every flow stays clickable in demos.
 */
export default function SignupPage() {
  const STORE  = getStore();
  const router = useRouter();
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [confirm,      setConfirm]      = useState("");
  const [busy,         setBusy]         = useState(false);
  const [err,          setErr]          = useState<string | null>(null);

  async function emailSignup(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (password !== confirm)  return setErr("Passwords don't match.");
    if (password.length < 6)   return setErr("Use at least 6 characters.");
    if (!email.includes("@"))  return setErr("Enter a valid email.");
    setBusy(true);
    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/home` },
      });
      setBusy(false);
      if (error) return setErr(error.message);
    } else {
      setBusy(false);
    }
    router.push(`/verify?email=${encodeURIComponent(email)}`);
  }

  async function googleSignup() {
    setErr(null);
    const sb = getSupabase();
    if (!sb) {
      setErr("Supabase isn't connected — use email + password.");
      return;
    }
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options:  { redirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/home` },
    });
    if (error) setErr(error.message);
  }

  return (
    <div className="text-center">
      {/* Centered primary-colour icon tile */}
      <div
        className="mx-auto h-16 w-16 rounded-2xl flex items-center justify-center text-white shadow-md"
        style={{ background: STORE.primary }}
      >
        <PersonPlusIcon />
      </div>

      <h1 className="mt-5 text-3xl font-extrabold text-gray-900 tracking-tight">Create your account</h1>
      <p className="mt-2 text-base text-gray-500">Sign up to get started</p>

      {/* The form card */}
      <section className="mt-8 rounded-2xl bg-white shadow-card p-5 text-left">
        {/* Google */}
        <button
          type="button"
          onClick={googleSignup}
          className="w-full flex items-center justify-center gap-3 rounded-xl border border-gray-200 bg-white py-3.5 text-sm font-bold hover:bg-gray-50"
        >
          <GoogleG />
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-widest text-gray-400 font-semibold">
          <div className="flex-1 h-px bg-gray-200" />
          OR
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <form onSubmit={emailSignup} className="space-y-4">
          <Field
            label="Email" type="email" autoComplete="email"
            value={email} onChange={setEmail}
            placeholder="you@example.com"
            icon={<MailIcon />}
          />
          <Field
            label="Password" type="password" autoComplete="new-password"
            value={password} onChange={setPassword}
            placeholder="••••••••"
            icon={<LockIcon />}
          />
          <Field
            label="Confirm Password" type="password" autoComplete="new-password"
            value={confirm} onChange={setConfirm}
            placeholder="••••••••"
            icon={<LockIcon />}
          />
          {err && <div className="text-sm text-red-600">{err}</div>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl py-3.5 text-base font-bold text-white disabled:opacity-60 mt-2"
            style={{ background: STORE.primary }}
          >
            {busy ? "Creating account…" : "Create account"}
          </button>
        </form>
      </section>

      <p className="mt-6 text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/verify" className="font-bold" style={{ color: STORE.primary }}>
          Log in
        </Link>
      </p>

      {!isSupabaseConfigured() && (
        <p className="mt-6 text-[11px] uppercase tracking-widest text-gray-400">
          Mock mode — set Supabase env vars to wire real auth
        </p>
      )}
    </div>
  );
}

/* ── Form field with leading icon ────────────────────────────────── */

function Field({
  label, type, value, onChange, placeholder, autoComplete, icon,
}: {
  label:        string;
  type:         string;
  value:        string;
  onChange:     (v: string) => void;
  placeholder?: string;
  autoComplete?: string;
  icon:         React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-gray-900 mb-1.5">{label}</span>
      <div className="relative">
        <span className="absolute inset-y-0 left-3 flex items-center text-gray-400">{icon}</span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[var(--store-primary)] focus:border-[var(--store-primary)]"
        />
      </div>
    </label>
  );
}

/* ── Icons ───────────────────────────────────────────────────────── */

function PersonPlusIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="22" y1="11" x2="16" y2="11" />
    </svg>
  );
}
function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.8 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4 13 4 4 13 4 24s9 20 20 20c11 0 20-9 20-20 0-1.2-.1-2.3-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4c-7.5 0-14 4.3-17.7 10.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.4 35.4 26.9 36 24 36c-5.2 0-9.6-3.1-11.3-7.5l-6.5 5C9.7 39.5 16.3 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.7 2-2 3.8-3.8 5.1l6.2 5.2c-.4.4 6.3-4.6 6.3-14.3 0-1.2-.1-2.3-.4-3.5z"/>
    </svg>
  );
}
