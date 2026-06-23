import withPWAInit from "next-pwa";

const withPWA = withPWAInit({
  dest:           "public",
  // Disable the service worker in dev so changes always show without
  // a hard refresh. Only the production build registers it.
  disable:        process.env.NODE_ENV === "development",
  register:       true,
  skipWaiting:    true,
  // Treat the start_url as cacheable so the install flow on iOS finds
  // a valid offline entry-point on first open.
  fallbacks: {
    document: "/home",
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default withPWA(nextConfig);
