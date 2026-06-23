/**
 * Single source of truth for the active restaurant theme. Every screen
 * pulls colours, labels, and copy from `getStore()` so swapping
 * `NEXT_PUBLIC_STORE=mcdonalds|starbucks|...` at deploy time re-skins
 * the in-trip restaurant chrome without code changes.
 */
export const STORES = {
  mcdonalds: {
    name:        "McDonald's",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#DA291C",
    accent:      "#FFC72C",
    storeLabel:  "McDonald's - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · McDonald's",
    pwaShort:    "Uber McD",
  },
  starbucks: {
    name:        "Starbucks",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#006241",
    accent:      "#FFFFFF",
    storeLabel:  "Starbucks - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Starbucks",
    pwaShort:    "Uber Sbux",
  },
  subway: {
    name:        "Subway",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#008C15",
    accent:      "#FFC72C",
    storeLabel:  "Subway - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Subway",
    pwaShort:    "Uber Sub",
  },
  kfc: {
    name:        "KFC",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#F40027",
    accent:      "#FFFFFF",
    storeLabel:  "KFC - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · KFC",
    pwaShort:    "Uber KFC",
  },
  burgerking: {
    name:        "Burger King",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#D62300",
    accent:      "#FFAA00",
    storeLabel:  "Burger King - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Burger King",
    pwaShort:    "Uber BK",
  },
  fiveguys: {
    name:        "Five Guys",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#ED174F",
    accent:      "#FFFFFF",
    storeLabel:  "Five Guys - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Five Guys",
    pwaShort:    "Uber 5G",
  },
  pizzahut: {
    name:        "Pizza Hut",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#D71920",
    accent:      "#FFFFFF",
    storeLabel:  "Pizza Hut - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Pizza Hut",
    pwaShort:    "Uber PH",
  },
  chickfila: {
    name:        "Chick-fil-A",
    flow:        "Uber Eats · Restaurant Pickup",
    primary:     "#DD0031",
    accent:      "#FFFFFF",
    storeLabel:  "Chick-fil-A - Fairfield",
    exitMsg:     "Thanks for delivering with Uber Eats!",
    wordmark:    "uber",
    wordmarkSub: "eats",
    pwaName:     "Uber Eats · Chick-fil-A",
    pwaShort:    "Uber CFA",
  },
} as const;

export type StoreKey = keyof typeof STORES;

/** Strip whitespace + lowercase so env vars piped from `echo` (which
 *  keep their trailing newline) still resolve to the right theme. */
function envKey(): StoreKey {
  const raw = (process.env.NEXT_PUBLIC_STORE ?? "mcdonalds").trim().toLowerCase();
  return (raw as StoreKey);
}

export function getStore(): (typeof STORES)[StoreKey] {
  const key = envKey();
  return STORES[key] ?? STORES.mcdonalds;
}

export function getStoreKey(): StoreKey {
  const key = envKey();
  return STORES[key] ? key : "mcdonalds";
}
