"use client";

/**
 * Anonymous per-device session ID. Generated on first load, persisted
 * in localStorage. Used to tag geo pings + delivery telemetry so the
 * admin tracking dashboard can group pings into "this user". Never
 * tied to PII — if the driver edits their display name it shows up
 * as a label alongside this ID.
 */
const KEY = "spark-session-id";

export function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = window.localStorage.getItem(KEY);
  if (!id) {
    id = "s_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    window.localStorage.setItem(KEY, id);
  }
  return id;
}
