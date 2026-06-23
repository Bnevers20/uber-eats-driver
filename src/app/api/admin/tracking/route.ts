import { NextRequest, NextResponse } from "next/server";

/**
 * Admin telemetry reader. Returns the most recent ping for every
 * session active in the last `windowSec` seconds (default 30 min).
 * Token-gated by KILLSWITCH_SECRET — same secret as /admin/killswitch.
 */
const REDIS_URL   = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const SECRET      = process.env.KILLSWITCH_SECRET;

interface Ping {
  sessionId:  string;
  coords:     [number, number];
  city:       string | null;
  partner:    string | null;
  tripId:     string | null;
  step:       number | null;
  driverName: string | null;
  ts:         number;
}

async function upstashZRangeByScore(key: string, min: number, max: number): Promise<string[]> {
  if (!REDIS_URL || !REDIS_TOKEN) return [];
  const res = await fetch(
    `${REDIS_URL}/zrangebyscore/${encodeURIComponent(key)}/${min}/${max}`,
    { headers: { Authorization: `Bearer ${REDIS_TOKEN}` }, cache: "no-store" },
  );
  if (!res.ok) return [];
  const j = await res.json().catch(() => null) as { result?: string[] } | null;
  return j?.result ?? [];
}

async function upstashMGet(keys: string[]): Promise<Array<string | null>> {
  if (!REDIS_URL || !REDIS_TOKEN || keys.length === 0) return [];
  const path = keys.map((k) => encodeURIComponent(k)).join("/");
  const res = await fetch(`${REDIS_URL}/mget/${path}`, {
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    cache:   "no-store",
  });
  if (!res.ok) return [];
  const j = await res.json().catch(() => null) as { result?: Array<string | null> } | null;
  return j?.result ?? [];
}

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get("token");
  if (!SECRET || token !== SECRET) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!REDIS_URL || !REDIS_TOKEN) {
    return NextResponse.json({ ok: false, error: "upstash-not-configured", pings: [] });
  }
  const windowSec = Number(new URL(req.url).searchParams.get("window") ?? "1800");
  const cutoff    = Date.now() - windowSec * 1000;

  const sessionIds = await upstashZRangeByScore("spark:track:idx", cutoff, Date.now());
  if (sessionIds.length === 0) return NextResponse.json({ ok: true, pings: [] });

  const raws = await upstashMGet(sessionIds.map((s) => `spark:track:${s}`));
  const pings: Ping[] = [];
  for (const raw of raws) {
    if (!raw) continue;
    try {
      pings.push(JSON.parse(raw) as Ping);
    } catch { /* skip bad rows */ }
  }
  // newest first
  pings.sort((a, b) => b.ts - a.ts);
  return NextResponse.json({ ok: true, pings });
}
