import { NextResponse, type NextRequest } from "next/server";
import { isKilled } from "@/lib/killswitch";

/**
 * Routes the entire app to /offline when Ben flips the kill switch.
 * Static assets, the admin tools, the offline page itself, and the
 * kill-switch API are always reachable so:
 *   1. Ben can still flip it back on while the rest of the app is dark.
 *   2. The offline page's CSS + icon load even when everything else is
 *      gated.
 *
 * Edge runtime — runs in ~ms per request via Vercel's edge network.
 */
const ALWAYS_OPEN = [
  "/offline",
  "/admin",            // entire /admin/* tree (killswitch + tracking)
  "/api/admin",        // entire /api/admin/* tree
  "/_next",
  "/icons",
  "/favicon.ico",
  "/manifest.webmanifest",
  "/sw.js",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (ALWAYS_OPEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }
  const killed = await isKilled();
  if (!killed) return NextResponse.next();

  // Don't redirect API consumers to an HTML page — they get JSON.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ ok: false, error: "service-paused" }, { status: 503 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/offline";
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip the matcher for static files so the middleware never runs on
  // image/font/css fetches.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|sw.js|manifest.webmanifest|.*\\..*).*)"],
};
