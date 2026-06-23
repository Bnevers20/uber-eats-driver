/**
 * In-memory mock data. Used when NEXT_PUBLIC_SUPABASE_* aren't set so
 * every screen renders an end-to-end clickable demo without needing a
 * live Supabase project.
 *
 * The app is branded as "Uber Eats Driver" (a single deploy) and the
 * trip list is a MIX of orders from different restaurants — one
 * McDonald's order, one Starbucks run, one KFC bucket, etc. Each
 * trip carries a `partner` key that the offer card uses to surface
 * the right restaurant name + brand colour.
 *
 * Realistic chain-restaurant menu items and prices.
 */
import { STORES, type StoreKey } from "./storeConfig";
import type { Trip, TripItem, Profile } from "./types";

export const MOCK_PROFILE: Profile = {
  id:               "mock-user",
  username:         "David Ramirez",
  email:            "driver@example.com",
  rating:           4.9,
  total_deliveries: 142,
};

/* ─────────────────────────────────────────────────────────────────────
 *  Per-restaurant catalogues — realistic menu items + prices.
 * ────────────────────────────────────────────────────────────────────*/

type CatalogItem = Omit<TripItem, "id" | "trip_id" | "status">;

const CATALOG: Record<StoreKey, CatalogItem[]> = {
  mcdonalds: [
    { name: "Big Mac",                       category: "Burgers",   qty: 1, price: 5.99, barcode: "100000010001", aisle: "Front Counter" },
    { name: "Quarter Pounder w/ Cheese",     category: "Burgers",   qty: 1, price: 6.99, barcode: "100000010002", aisle: "Front Counter" },
    { name: "McChicken",                     category: "Sandwiches", qty: 1, price: 3.99, barcode: "100000010003", aisle: "Front Counter" },
    { name: "10 Pc Chicken McNuggets",       category: "Chicken",   qty: 1, price: 7.99, barcode: "100000010004", aisle: "Pickup Shelf A" },
    { name: "Filet-O-Fish",                  category: "Sandwiches", qty: 1, price: 5.49, barcode: "100000010005", aisle: "Front Counter" },
    { name: "Large Fries",                   category: "Sides",     qty: 1, price: 3.99, barcode: "100000010006", aisle: "Front Counter" },
    { name: "Iced Coffee",                   category: "Drinks",    qty: 1, price: 2.99, barcode: "100000010007", aisle: "Drive-Thru Bay 2" },
    { name: "McFlurry with Oreo",            category: "Desserts",  qty: 1, price: 4.49, barcode: "100000010008", aisle: "Pickup Shelf A" },
  ],
  starbucks: [
    { name: "Grande Caffè Latte",            category: "Espresso",  qty: 1, price: 5.45, barcode: "200000020001", aisle: "Handoff Counter" },
    { name: "Caramel Macchiato",             category: "Espresso",  qty: 1, price: 5.95, barcode: "200000020002", aisle: "Handoff Counter" },
    { name: "Iced White Chocolate Mocha",    category: "Iced",      qty: 1, price: 5.75, barcode: "200000020003", aisle: "Handoff Counter" },
    { name: "Bacon Gouda Breakfast Sandwich", category: "Food",      qty: 1, price: 5.95, barcode: "200000020004", aisle: "Warming Case" },
    { name: "Spinach Feta Wrap",             category: "Food",      qty: 1, price: 5.95, barcode: "200000020005", aisle: "Warming Case" },
    { name: "Chocolate Croissant",           category: "Bakery",    qty: 1, price: 3.95, barcode: "200000020006", aisle: "Pastry Case" },
    { name: "Pumpkin Loaf",                  category: "Bakery",    qty: 1, price: 3.95, barcode: "200000020007", aisle: "Pastry Case" },
  ],
  subway: [
    { name: "Italian B.M.T. Footlong",       category: "Footlongs", qty: 1, price: 9.99, barcode: "300000030001", aisle: "Pickup Shelf A" },
    { name: "Tuna Footlong",                 category: "Footlongs", qty: 1, price: 9.49, barcode: "300000030002", aisle: "Pickup Shelf A" },
    { name: "Meatball Marinara Footlong",    category: "Footlongs", qty: 1, price: 8.99, barcode: "300000030003", aisle: "Pickup Shelf A" },
    { name: "Chicken Bacon Ranch Footlong",  category: "Footlongs", qty: 1, price: 10.99, barcode: "300000030004", aisle: "Pickup Shelf A" },
    { name: "Spicy Italian 6-Inch",          category: "Sixes",     qty: 1, price: 8.49, barcode: "300000030005", aisle: "Pickup Shelf A" },
    { name: "Footlong Cookie",               category: "Sides",     qty: 1, price: 4.99, barcode: "300000030006", aisle: "Front Counter" },
    { name: "Doritos Nacho Cheese",          category: "Sides",     qty: 1, price: 2.49, barcode: "300000030007", aisle: "Front Counter" },
  ],
  kfc: [
    { name: "8 pc Original Recipe Bucket",   category: "Buckets",   qty: 1, price: 24.99, barcode: "400000040001", aisle: "Window 1" },
    { name: "Famous Bowl",                   category: "Bowls",     qty: 1, price: 7.99, barcode: "400000040002", aisle: "Pickup Shelf A" },
    { name: "4 pc Spicy Tenders",            category: "Tenders",   qty: 1, price: 7.49, barcode: "400000040003", aisle: "Pickup Shelf A" },
    { name: "KFC Chicken Sandwich",          category: "Sandwiches", qty: 1, price: 5.49, barcode: "400000040004", aisle: "Front Counter" },
    { name: "Mac & Cheese",                  category: "Sides",     qty: 1, price: 3.99, barcode: "400000040005", aisle: "Front Counter" },
    { name: "Coleslaw",                      category: "Sides",     qty: 1, price: 3.49, barcode: "400000040006", aisle: "Front Counter" },
    { name: "Biscuits (3 pc)",               category: "Sides",     qty: 1, price: 3.99, barcode: "400000040007", aisle: "Front Counter" },
  ],
  burgerking: [
    { name: "Whopper Combo",                 category: "Combos",    qty: 1, price: 9.99, barcode: "500000050001", aisle: "Drive-Thru Bay 2" },
    { name: "Original Chicken Sandwich",     category: "Sandwiches", qty: 1, price: 5.99, barcode: "500000050002", aisle: "Front Counter" },
    { name: "Bacon King",                    category: "Burgers",   qty: 1, price: 9.99, barcode: "500000050003", aisle: "Front Counter" },
    { name: "Spicy Ch'King",                 category: "Sandwiches", qty: 1, price: 5.49, barcode: "500000050004", aisle: "Front Counter" },
    { name: "Onion Rings",                   category: "Sides",     qty: 1, price: 2.99, barcode: "500000050005", aisle: "Front Counter" },
    { name: "Impossible Whopper",            category: "Burgers",   qty: 1, price: 7.99, barcode: "500000050006", aisle: "Front Counter" },
  ],
  fiveguys: [
    { name: "Bacon Cheeseburger",            category: "Burgers",   qty: 1, price: 11.49, barcode: "600000060001", aisle: "Pickup Shelf A" },
    { name: "Little Hamburger",              category: "Burgers",   qty: 1, price: 7.49, barcode: "600000060002", aisle: "Pickup Shelf A" },
    { name: "Cajun Fries",                   category: "Sides",     qty: 1, price: 5.99, barcode: "600000060003", aisle: "Front Counter" },
    { name: "Hot Dog",                       category: "Dogs",      qty: 1, price: 6.49, barcode: "600000060004", aisle: "Pickup Shelf A" },
    { name: "Vanilla Shake",                 category: "Shakes",    qty: 1, price: 5.49, barcode: "600000060005", aisle: "Shake Counter" },
  ],
  pizzahut: [
    { name: "Large Pepperoni Pizza",         category: "Pizza",     qty: 1, price: 14.99, barcode: "700000070001", aisle: "Pickup Shelf A" },
    { name: "Large Meat Lover's",            category: "Pizza",     qty: 1, price: 17.99, barcode: "700000070002", aisle: "Pickup Shelf A" },
    { name: "Breadsticks",                   category: "Sides",     qty: 1, price: 5.49, barcode: "700000070003", aisle: "Front Counter" },
    { name: "Hot Honey Pizza",               category: "Pizza",     qty: 1, price: 16.99, barcode: "700000070004", aisle: "Pickup Shelf A" },
    { name: "Cinnabon Mini Rolls",           category: "Desserts",  qty: 1, price: 5.49, barcode: "700000070005", aisle: "Front Counter" },
  ],
  chickfila: [
    { name: "Spicy Deluxe Sandwich",         category: "Sandwiches", qty: 1, price: 9.65, barcode: "800000080001", aisle: "Front Counter" },
    { name: "Original Chicken Sandwich",     category: "Sandwiches", qty: 1, price: 6.79, barcode: "800000080002", aisle: "Front Counter" },
    { name: "12 ct Nuggets",                 category: "Nuggets",   qty: 1, price: 9.65, barcode: "800000080003", aisle: "Pickup Shelf A" },
    { name: "Mac & Cheese",                  category: "Sides",     qty: 1, price: 4.85, barcode: "800000080004", aisle: "Front Counter" },
    { name: "Waffle Fries",                  category: "Sides",     qty: 1, price: 3.05, barcode: "800000080005", aisle: "Front Counter" },
    { name: "Frosted Lemonade",              category: "Drinks",    qty: 1, price: 4.85, barcode: "800000080006", aisle: "Drive-Thru Bay 2" },
  ],
};

/* ─────────────────────────────────────────────────────────────────────
 *  Mixed-restaurant trip builder.
 *  Each trip is one batch from a single restaurant. The home screen
 *  surfaces a mixed feed across many restaurants so the driver sees
 *  the whole Uber Eats marketplace at once.
 * ────────────────────────────────────────────────────────────────────*/

function pickN<T>(arr: readonly T[], n: number, seed: number): T[] {
  const out: T[] = [];
  const used = new Set<number>();
  let i = 0;
  while (out.length < Math.min(n, arr.length) && i < 50) {
    const idx = (seed * 9301 + 49297 + i * 233) % arr.length;
    if (!used.has(idx)) {
      used.add(idx);
      out.push(arr[idx]);
    }
    i++;
  }
  return out;
}

function buildItems(tripId: string, partner: StoreKey, count: number, seed: number): TripItem[] {
  const pool = CATALOG[partner] ?? CATALOG.mcdonalds;
  return pickN(pool, count, seed).map((it, i) => ({
    ...it,
    id:      `${tripId}-${i + 1}`,
    trip_id: tripId,
    status:  "pending",
  }));
}

interface TripSpec {
  id:            string;
  customer_name: string;
  partner:       StoreKey;
  fare_base:     number;
  tip:           number;
  miles:         number;
  status:        "available" | "completed";
  current_step:  number;
  itemCount:     number;
  seed:          number;
  minutesAgo:    number;
}

const SPECS: TripSpec[] = [
  { id: "t-sarah",   customer_name: "Sarah Mitchell",  partner: "mcdonalds",  fare_base: 4.50, tip: 3.50, miles: 2.1, status: "available", current_step: 1, itemCount: 3, seed: 11, minutesAgo: 0 },
  { id: "t-marcus",  customer_name: "Marcus Johnson",  partner: "starbucks",  fare_base: 5.25, tip: 4.00, miles: 2.8, status: "available", current_step: 1, itemCount: 2, seed: 19, minutesAgo: 6 },
  { id: "t-priya",   customer_name: "Priya Patel",     partner: "subway",     fare_base: 6.00, tip: 5.50, miles: 3.4, status: "available", current_step: 1, itemCount: 2, seed: 27, minutesAgo: 12 },
  { id: "t-jordan",  customer_name: "Jordan Lee",      partner: "kfc",        fare_base: 7.00, tip: 6.00, miles: 4.1, status: "available", current_step: 1, itemCount: 4, seed: 41, minutesAgo: 18 },
  { id: "t-elena",   customer_name: "Elena Park",      partner: "burgerking", fare_base: 5.50, tip: 3.00, miles: 2.6, status: "available", current_step: 1, itemCount: 2, seed: 67, minutesAgo: 22 },
  { id: "t-andre",   customer_name: "Andre Williams",  partner: "fiveguys",   fare_base: 6.50, tip: 5.00, miles: 3.2, status: "available", current_step: 1, itemCount: 3, seed: 73, minutesAgo: 26 },
  { id: "t-rachel",  customer_name: "Rachel Cohen",    partner: "pizzahut",   fare_base: 7.50, tip: 4.50, miles: 4.6, status: "available", current_step: 1, itemCount: 2, seed: 89, minutesAgo: 35 },
  { id: "t-tyler",   customer_name: "Tyler Brooks",    partner: "chickfila",  fare_base: 4.75, tip: 5.50, miles: 1.9, status: "available", current_step: 1, itemCount: 3, seed: 97, minutesAgo: 8 },
  { id: "t-completed", customer_name: "Maya Singh",    partner: "starbucks",  fare_base: 5.00, tip: 3.50, miles: 2.4, status: "completed", current_step: 7, itemCount: 2, seed: 103, minutesAgo: 95 },
];

export const MOCK_TRIPS: Trip[] = SPECS.map((s) => {
  const store = STORES[s.partner];
  return {
    id:            s.id,
    customer_name: s.customer_name,
    store_label:   store.storeLabel,
    partner:       s.partner,
    fare_base:     s.fare_base,
    tip:           s.tip,
    miles:         s.miles,
    status:        s.status,
    current_step:  s.current_step,
    created_at:    new Date(Date.now() - s.minutesAgo * 60 * 1000).toISOString(),
    items:         s.itemCount > 0 ? buildItems(s.id, s.partner, s.itemCount, s.seed) : [],
  };
});

/* ─────────────────────────────────────────────────────────────────────
 * Session-only mutator API for the mock backend.
 * ────────────────────────────────────────────────────────────────────*/

const STATE: { trips: Trip[] } = { trips: structuredClone(MOCK_TRIPS) };

const AVAILABLE_FLOOR = 6;

/**
 * Keeps the Offers feed populated forever. Every time the home page
 * reads the trip list, if available offers have dropped below the
 * floor we top up by cloning the seed SPECS into fresh IDs so the
 * driver always has something to accept.
 */
function replenishOffers(): void {
  const available = STATE.trips.filter((t) => t.status === "available");
  if (available.length >= AVAILABLE_FLOOR) return;

  const offerSpecs = SPECS.filter((s) => s.status === "available");
  const need       = Math.max(AVAILABLE_FLOOR - available.length, offerSpecs.length);
  const now        = Date.now();

  for (let i = 0; i < need; i++) {
    const s     = offerSpecs[i % offerSpecs.length];
    const store = STORES[s.partner];
    const newId = `${s.id}-${now}-${i}`;
    STATE.trips.push({
      id:            newId,
      customer_name: s.customer_name,
      store_label:   store.storeLabel,
      partner:       s.partner,
      fare_base:     s.fare_base,
      tip:           s.tip,
      miles:         s.miles,
      status:        "available",
      current_step:  1,
      created_at:    new Date(now - i * 60_000).toISOString(),
      items:         buildItems(newId, s.partner, s.itemCount, s.seed + i * 7),
    });
  }
}

export function listMockTrips(): Trip[] {
  replenishOffers();
  return STATE.trips;
}

/**
 * Up to `n` substitution candidates for `item` drawn from the restaurant's
 * own menu. Prefers same-category items, fills in with anything else
 * from the menu if the category is sparse. Excludes the exact item
 * being subbed.
 */
export function getSubstitutionsFor(
  partner: StoreKey,
  item: { name: string; category: string },
  n = 5,
): CatalogItem[] {
  const pool = CATALOG[partner] ?? CATALOG.mcdonalds;
  const sameCat = pool.filter((p) => p.category === item.category && p.name !== item.name);
  const others  = pool.filter((p) => p.category !== item.category && p.name !== item.name);
  return [...sameCat, ...others].slice(0, n);
}

export function getMockTrip(id: string): Trip | undefined {
  return STATE.trips.find((t) => t.id === id);
}

export function updateMockTrip(id: string, patch: Partial<Trip>): Trip | undefined {
  const t = getMockTrip(id);
  if (!t) return undefined;
  Object.assign(t, patch);
  return t;
}

export function updateMockItem(
  tripId: string,
  itemId: string,
  patch: Partial<TripItem>,
): TripItem | undefined {
  const trip = getMockTrip(tripId);
  if (!trip || !trip.items) return undefined;
  const item = trip.items.find((i) => i.id === itemId);
  if (!item) return undefined;
  Object.assign(item, patch);
  return item;
}
