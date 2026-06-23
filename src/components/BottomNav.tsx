"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Fixed bottom navigation visible on every (app) route. Active item
 * draws in the store's primary colour so the bar themes itself for
 * Walmart blue vs Target red automatically.
 */
const ITEMS = [
  { href: "/home",          label: "Home",     icon: HomeIcon  },
  { href: "/trips",         label: "Trips",    icon: TripsIcon },
  { href: "/earnings",      label: "Earnings", icon: EarnIcon  },
  { href: "/notifications", label: "Alerts",   icon: BellIcon  },
  { href: "/more",          label: "More",     icon: MoreIcon  },
];

export default function BottomNav() {
  const pathname = usePathname() ?? "";

  return (
    <nav
      className="
        fixed inset-x-0 bottom-0 z-30 bg-white border-t border-gray-200
        grid grid-cols-5 text-[10px] font-semibold uppercase tracking-wider
      "
      // Pad for the iPhone home-indicator strip when running standalone.
      style={{ paddingBottom: "var(--safe-bottom, 0px)" }}
      aria-label="Primary"
    >
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center justify-center py-2.5 transition-colors"
            style={{ color: active ? "var(--store-primary)" : "#6b7280" }}
          >
            <Icon active={active} />
            <span className="mt-1">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ── Icons (inline SVG so the bar is colour-driven by parent text) ── */

interface IconProps { active?: boolean }

function HomeIcon({}: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9" />
    </svg>
  );
}
function TripsIcon({}: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="7" width="13" height="10" rx="1" />
      <path d="M15 10h4l2 3v4h-6" />
      <circle cx="6"  cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </svg>
  );
}
function EarnIcon({}: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2v20" />
      <path d="M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}
function BellIcon({}: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9z" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}
function MoreIcon({}: IconProps) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="5"  cy="12" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="19" cy="12" r="1.5" />
    </svg>
  );
}
