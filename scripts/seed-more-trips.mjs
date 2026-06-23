#!/usr/bin/env node
/**
 * Adds 10 demo trips to the Supabase project so the Offers list demos
 * varied. Each trip carries two products picked from a five-item
 * catalog (iPad, AirPods Pro, Apple Watch S10, PlayStation 5, Xbox
 * Series X) — every unique two-item combination shows up at least once.
 *
 * Run after the initial schema seed:
 *
 *   node scripts/seed-more-trips.mjs
 *
 * Idempotent on the trip side — skips inserting a customer that
 * already has an open trip in `available` status, so re-runs don't
 * pile up duplicates.
 */
import { readFileSync } from "node:fs";

const envText = readFileSync(".env.local", "utf8");
for (const line of envText.split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!URL || !KEY) {
  console.error("Missing Supabase env vars in .env.local");
  process.exit(1);
}

const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function pg(method, path, body) {
  const res = await fetch(`${URL}/rest/v1/${path}`, {
    method,
    headers: {
      ...H,
      "Content-Type": "application/json",
      Prefer:         "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text}`);
  return json;
}

// ── Product catalog ────────────────────────────────────────────────
const P = {
  ipad:    { name: "iPad (10.9-inch)",      category: "Electronics", price: 349.00, barcode: "194253000001", aisle: "E12 - Sec 1" },
  airpods: { name: "Apple AirPods Pro",     category: "Electronics", price: 249.99, barcode: "194253376910", aisle: "E12 - Sec 3" },
  watch:   { name: "Apple Watch Series 10", category: "Electronics", price: 399.00, barcode: "194253000002", aisle: "E12 - Sec 2" },
  ps5:     { name: "PlayStation 5",         category: "Gaming",      price: 499.99, barcode: "711719000004", aisle: "G3 - Sec 1"  },
  xbox:    { name: "Xbox Series X",         category: "Gaming",      price: 499.99, barcode: "889842000005", aisle: "G3 - Sec 2"  },
};

// ── 10 trips, all 10 unique 2-product combinations ────────────────
const STORE_LABEL = "Walmart Supercenter - Fairfield";

const TRIPS = [
  { customer: "James Thornton",  miles: 2.4, fare_base: 9.00,  tip: 5.00, items: [P.ipad,    P.airpods] },
  { customer: "Amy Chen",        miles: 1.9, fare_base: 8.25,  tip: 4.00, items: [P.ipad,    P.watch  ] },
  { customer: "Marcus Reed",     miles: 4.2, fare_base: 11.50, tip: 7.00, items: [P.ipad,    P.ps5    ] },
  { customer: "Jasmine Wright",  miles: 3.6, fare_base: 10.50, tip: 6.00, items: [P.ipad,    P.xbox   ] },
  { customer: "Angela Brooks",   miles: 3.1, fare_base: 10.00, tip: 5.50, items: [P.airpods, P.watch  ] },
  { customer: "Devon Carter",    miles: 2.8, fare_base: 9.50,  tip: 5.50, items: [P.airpods, P.ps5    ] },
  { customer: "Tyler Brooks",    miles: 5.2, fare_base: 12.50, tip: 8.00, items: [P.airpods, P.xbox   ] },
  { customer: "Olivia Park",     miles: 2.1, fare_base: 8.75,  tip: 4.50, items: [P.watch,   P.ps5    ] },
  { customer: "Brandon Hill",    miles: 3.9, fare_base: 11.00, tip: 6.50, items: [P.watch,   P.xbox   ] },
  { customer: "Andre Davis",     miles: 4.5, fare_base: 12.00, tip: 7.50, items: [P.ps5,     P.xbox   ] },
];

(async () => {
  // Idempotency: skip customers that already have any trip in our DB.
  const existing = await pg(
    "GET",
    `trips?select=customer_name`,
  );
  const have = new Set(existing.map((t) => t.customer_name));

  let inserted = 0;
  for (const t of TRIPS) {
    if (have.has(t.customer)) {
      console.log(`skip  ${t.customer} (already present)`);
      continue;
    }
    const [tripRow] = await pg("POST", "trips?select=id", [{
      customer_name: t.customer,
      store_label:   STORE_LABEL,
      fare_base:     t.fare_base,
      tip:           t.tip,
      miles:         t.miles,
      status:        "available",
      current_step:  1,
    }]);
    const items = t.items.map((p) => ({
      trip_id:  tripRow.id,
      name:     p.name,
      category: p.category,
      qty:      1,
      price:    p.price,
      barcode:  p.barcode,
      aisle:    p.aisle,
      status:   "pending",
    }));
    await pg("POST", "trip_items", items);
    inserted++;
    const total = (t.fare_base + t.tip).toFixed(2);
    console.log(`+ ${t.customer.padEnd(18)} $${total.padStart(5)}  ${t.items.map((i) => i.name).join(" + ")}`);
  }
  console.log(`\nseeded ${inserted} new trips, ${TRIPS.length - inserted} skipped`);
})().catch((e) => { console.error(e.message || e); process.exit(1); });
