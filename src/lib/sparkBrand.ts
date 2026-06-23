/**
 * Uber Eats Driver app brand identity. The CHROME of the app — header,
 * tab bar, bottom nav, manifest — never changes per restaurant. The
 * driver opens "Uber Eats Driver" and sees offers from many merchants.
 *
 * Per-trip restaurant branding lives in [[storeConfig]] / STORES and is
 * surfaced only on the offer card and the in-flow Store/Shop screens.
 */
export const SPARK_BRAND = {
  // Uber Eats black — primary app chrome.
  primary:     "#000000",
  // Uber Eats green accent — pills, active indicators, action highlights.
  accent:      "#06C167",
  wordmark:    "uber",
  wordmarkSub: "eats",
  pwaName:     "Uber Eats Driver",
  pwaShort:    "Uber Eats",
} as const;
