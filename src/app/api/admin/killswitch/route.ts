import { NextRequest, NextResponse } from "next/server";
import { isKilled, setKilled, isUpstashConfigured } from "@/lib/killswitch";

const SECRET = process.env.KILLSWITCH_SECRET;

function authed(req: NextRequest): boolean {
  if (!SECRET) return false;
  const token =
    new URL(req.url).searchParams.get("token") ||
    req.headers.get("authorization")?.replace("Bearer ", "");
  return token === SECRET;
}

export async function GET(req: NextRequest) {
  if (!authed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    ok:                 true,
    killed:             await isKilled(),
    upstashConfigured:  isUpstashConfigured(),
  });
}

export async function POST(req: NextRequest) {
  if (!authed(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { killed?: boolean };
  if (typeof body.killed !== "boolean") {
    return NextResponse.json({ ok: false, error: "killed (boolean) required" }, { status: 400 });
  }
  try {
    await setKilled(body.killed);
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 503 },
    );
  }
  return NextResponse.json({ ok: true, killed: body.killed });
}
