"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client. Lazy-created so module import order doesn't
 * try to read env vars before they're available, and so the whole app
 * still loads when Supabase is intentionally unconfigured (mock mode).
 *
 * Pair with `isSupabaseConfigured()` at every call site so the UI can
 * gracefully fall back to lib/mock data when there's no backend wired.
 */
let _client: SupabaseClient | null = null;

/** Accept either the legacy `_ANON_KEY` env var or Supabase's newer
 *  `_PUBLISHABLE_KEY` naming (`sb_publishable_...`). Functionally
 *  identical from the JS client's perspective. */
function getKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && getKey());
}

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (_client) return _client;
  _client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    getKey()!,
  );
  return _client;
}
