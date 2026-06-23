/**
 * Spark Driver kill switch.
 *
 * Reads a single boolean flag from Upstash Redis via its public REST
 * API (Edge-runtime safe — no Node SDK), and falls back to the env
 * var APP_DISABLED if Upstash isn't wired up yet. The middleware
 * checks this on every request and routes everything to /offline
 * when the flag is true.
 *
 * Wiring options (set env vars on Vercel prod):
 *   - Instant flip: UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 *     (free Upstash Redis DB — add via Vercel Marketplace integrations
 *     or create one at upstash.com and paste the REST URL + token).
 *   - Slow flip: APP_DISABLED=true / false (toggled via the Vercel env
 *     editor + a redeploy each time — about 30 s round-trip).
 *
 * Admin page at /admin/killswitch flips the Upstash flag with one tap.
 * Token-gated by KILLSWITCH_SECRET.
 */

const REDIS_URL   = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const ENV_FLAG    = (process.env.APP_DISABLED ?? "").toLowerCase() === "true";

export const KILLSWITCH_KEY = "spark:killswitch";

async function upstashGet(): Promise<string | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;
  const res = await fetch(`${REDIS_URL}/get/${KILLSWITCH_KEY}`, {
    headers:     { Authorization: `Bearer ${REDIS_TOKEN}` },
    cache:       "no-store",
  });
  if (!res.ok) return null;
  const j = await res.json().catch(() => null) as { result?: string | null } | null;
  return j?.result ?? null;
}

async function upstashSet(value: string): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) throw new Error("upstash-not-configured");
  const res = await fetch(`${REDIS_URL}/set/${KILLSWITCH_KEY}/${encodeURIComponent(value)}`, {
    method:  "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
  if (!res.ok) throw new Error(`upstash-${res.status}`);
}

/**
 * True when the app should serve /offline. Never throws — on any
 * Upstash hiccup we err toward "live" so a stale flag can't silently
 * kill production.
 */
export async function isKilled(): Promise<boolean> {
  try {
    const v = await upstashGet();
    if (v === null) return ENV_FLAG;
    return v === "true" || v === "1";
  } catch {
    return ENV_FLAG;
  }
}

export async function setKilled(on: boolean): Promise<void> {
  await upstashSet(on ? "true" : "false");
}

export function isUpstashConfigured(): boolean {
  return Boolean(REDIS_URL && REDIS_TOKEN);
}
