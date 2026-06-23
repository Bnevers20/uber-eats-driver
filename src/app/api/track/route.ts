import { NextRequest, NextResponse } from "next/server";

/**
 * Telemetry sink. The Spark app posts an anonymised location ping
 * here whenever the driver moves; pings expire from Upstash after
 * 24 hours so the admin map shows current activity only.
 *
 * Stored shape (Redis hash keyed by session id):
 *   spark:track:<sessionId> = JSON.stringify(Ping) with EX 86400
 * Plus a parallel sorted set ordered by last-seen timestamp so the
 * admin endpoint can list recently active sessions cheaply:
 *   spark:track:idx → ZADD <sessionId> <timestamp>
 */
const REDIS_URL   = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

interface Ping {
  sessionId:    string;
  coords:       [number, number];
  city:         string | null;
  partner:      string | null;
  tripId:       string | null;
  step:         number | null;
  driverName:   string | null;
  ts:           number;
}

async function upstashSet(key: string, value: string, ttlSec: number): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) return;
  await fetch(`${REDIS_URL}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}?EX=${ttlSec}`, {
    method:  "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
}
async function upstashZAdd(key: string, score: number, member: string): Promise<void> {
  if (!REDIS_URL || !REDIS_TOKEN) return;
  await fetch(`${REDIS_URL}/zadd/${encodeURIComponent(key)}/${score}/${encodeURIComponent(member)}`, {
    method:  "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
  });
}

export async function POST(req: NextRequest) {
  if (!REDIS_URL || !REDIS_TOKEN) {
    // No-op when telemetry isn't wired — never break the visitor's UX.
    return NextResponse.json({ ok: true, mode: "noop" });
  }
  try {
    const body = (await req.json()) as Partial<Ping>;
    if (!body.sessionId || !Array.isArray(body.coords) || body.coords.length !== 2) {
      return NextResponse.json({ ok: false, error: "bad ping" }, { status: 400 });
    }
    const ping: Ping = {
      sessionId:  body.sessionId,
      coords:     body.coords as [number, number],
      city:       body.city ?? null,
      partner:    body.partner ?? null,
      tripId:     body.tripId ?? null,
      step:       typeof body.step === "number" ? body.step : null,
      driverName: body.driverName ?? null,
      ts:         Date.now(),
    };
    await Promise.all([
      upstashSet(`spark:track:${ping.sessionId}`, JSON.stringify(ping), 86_400),
      upstashZAdd(`spark:track:idx`, ping.ts, ping.sessionId),
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
