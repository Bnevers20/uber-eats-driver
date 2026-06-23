import { SPARK_BRAND } from "@/lib/sparkBrand";

/**
 * Served from middleware (via rewrite) whenever the kill switch is on.
 * Keep it self-contained — no client state, no API calls, no auth.
 */
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main className="min-h-dvh flex items-center justify-center px-6" style={{ background: SPARK_BRAND.primary }}>
      <div className="text-center text-white max-w-sm">
        <div className="mx-auto mb-6 h-20 w-20 rounded-2xl bg-white/10 flex items-center justify-center">
          <svg width="42" height="42" viewBox="0 0 24 24" fill={SPARK_BRAND.accent} aria-hidden>
            <polygon points="14,2 4,14 11,14 9,22 20,10 13,10 14,2" />
          </svg>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {SPARK_BRAND.wordmark}{" "}
          <span className="text-white/60 font-bold">{SPARK_BRAND.wordmarkSub}</span>
        </h1>
        <p className="mt-4 text-lg font-bold">Temporarily paused</p>
        <p className="mt-2 text-sm text-white/70 leading-relaxed">
          The app is offline for maintenance. We&apos;ll be back online shortly.
        </p>
      </div>
    </main>
  );
}
