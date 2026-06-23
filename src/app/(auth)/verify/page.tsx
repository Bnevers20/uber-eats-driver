"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getStore } from "@/lib/storeConfig";
import { getSupabase } from "@/lib/supabase";

export default function VerifyPageWrap() {
  return (
    <Suspense fallback={<div className="text-sm text-gray-400">Loading…</div>}>
      <VerifyPage />
    </Suspense>
  );
}

/**
 * Spark-driver-style email verification:
 *   - centered primary-color envelope tile
 *   - bold "Verify your email" headline + "We sent a code to {email}"
 *   - white card with 6 separated single-digit boxes (auto-advance,
 *     paste support), big primary "Verify" button, and a soft
 *     "Didn't receive the code? Resend" link
 *
 * Mock mode accepts any 6 digits and continues to /home so the rest
 * of the app stays demoable.
 */
function VerifyPage() {
  const STORE     = getStore();
  const router    = useRouter();
  const sp        = useSearchParams();
  const email     = sp.get("email") ?? "";
  const [digits,    setDigits]    = useState<string[]>(["", "", "", "", "", ""]);
  const [busy,      setBusy]      = useState(false);
  const [err,       setErr]       = useState<string | null>(null);
  const [resentAt,  setResentAt]  = useState<Date | null>(null);
  const inputs                    = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => { inputs.current[0]?.focus(); }, []);

  function setDigit(i: number, v: string) {
    if (!/^\d?$/.test(v)) return;
    const next = [...digits];
    next[i] = v;
    setDigits(next);
    if (v && i < 5) inputs.current[i + 1]?.focus();
  }

  function onPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = pasted.split("").concat(Array(6).fill("")).slice(0, 6);
    setDigits(next);
    inputs.current[Math.min(pasted.length, 5)]?.focus();
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const code = digits.join("");
    if (code.length !== 6) return setErr("Enter all 6 digits.");
    setBusy(true);
    const sb = getSupabase();
    if (sb && email) {
      const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
      setBusy(false);
      if (error) return setErr(error.message);
    } else {
      setBusy(false);
    }
    router.push("/home");
  }

  async function resend() {
    setErr(null);
    const sb = getSupabase();
    if (sb && email) {
      const { error } = await sb.auth.resend({ type: "signup", email });
      if (error) return setErr(error.message);
    }
    setResentAt(new Date());
  }

  return (
    <div className="text-center">
      {/* Envelope tile */}
      <div
        className="mx-auto h-16 w-16 rounded-2xl flex items-center justify-center text-white shadow-md"
        style={{ background: STORE.primary }}
      >
        <MailIcon />
      </div>

      <h1 className="mt-5 text-3xl font-extrabold text-gray-900 tracking-tight">Verify your email</h1>
      <p className="mt-2 text-base text-gray-500">
        We sent a code to {email
          ? <span className="font-semibold text-gray-700">{email}</span>
          : "your inbox"}
      </p>

      <section className="mt-8 rounded-2xl bg-white shadow-card p-5">
        <form onSubmit={verify} className="space-y-5">
          <div className="flex justify-center gap-2">
            {digits.map((d, i) => {
              const filled = !!d;
              return (
                <input
                  key={i}
                  ref={(el) => { inputs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onPaste={onPaste}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !d && i > 0) inputs.current[i - 1]?.focus();
                  }}
                  className="
                    w-11 h-14 text-center text-2xl font-bold rounded-xl
                    border bg-white text-gray-900
                    focus:outline-none focus:ring-2
                  "
                  style={{
                    borderColor:       filled ? "var(--store-primary)" : "#e5e7eb",
                    // Tailwind ring colour needs to be inline because
                    // it's CSS-var driven (Tailwind would need a custom config).
                    boxShadow:         filled ? `0 0 0 2px ${STORE.primary}33` : undefined,
                  }}
                />
              );
            })}
          </div>

          {err && <div className="text-sm text-red-600">{err}</div>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl py-3.5 text-base font-bold text-white disabled:opacity-60"
            style={{ background: STORE.primary }}
          >
            {busy ? "Verifying…" : "Verify"}
          </button>

          <button
            type="button"
            onClick={resend}
            className="w-full text-sm font-semibold text-gray-500 hover:text-gray-700"
          >
            {resentAt
              ? `Re-sent at ${resentAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
              : <>Didn&apos;t receive the code? <span className="font-bold" style={{ color: STORE.primary }}>Resend</span></>
            }
          </button>
        </form>
      </section>
    </div>
  );
}

function MailIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}
