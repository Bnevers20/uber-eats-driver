import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SPARK_BRAND } from "@/lib/sparkBrand";

export const metadata: Metadata = {
  title:       SPARK_BRAND.pwaName,
  description: "Uber Eats driver app — accept restaurant pickup offers, scan, and deliver.",
  manifest:    "/manifest.webmanifest",
  appleWebApp: {
    capable:        true,
    statusBarStyle: "default",
    title:          SPARK_BRAND.pwaShort,
  },
  icons: {
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor:           SPARK_BRAND.primary,
  width:                "device-width",
  initialScale:         1,
  maximumScale:         1,
  userScalable:         false,
  viewportFit:          "cover",
};

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      style={{
        // Tailwind reads these via the `primary` / `accent` aliases.
        // Locked to the Spark Driver brand — does not change per
        // partner; per-trip colour lives on the offer card.
        ["--store-primary" as never]: SPARK_BRAND.primary,
        ["--store-accent"  as never]: SPARK_BRAND.accent,
      }}
    >
      <body className="min-h-dvh antialiased font-sans bg-gray-100 text-gray-900">
        {/* Cache kill-switch — hit any URL with `?fresh=1` to nuke the
            service worker + all caches and reload clean. Lets us escape
            any stuck-cache scenario without forcing users to find iOS
            Safari's clear-site-data button. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.search.indexOf('fresh=1')>-1){if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));if('caches'in window)caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)));try{localStorage.clear();sessionStorage.clear();}catch(e){}setTimeout(()=>{location.replace(location.pathname);},250);}}catch(e){}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
