/**
 * Shared trip + item shapes. Mirrors the Supabase schema in
 * supabase/schema.sql so the mock fallback and the live DB return
 * compatible objects.
 */
export type TripStatus    = "available" | "accepted" | "completed";
export type TripItemStatus = "pending" | "verified" | "substituted" | "unavailable";

export interface Trip {
  id:             string;
  customer_name:  string;
  store_label:    string;
  /** Which Spark · GoLocal partner this trip belongs to.
   *  Drives the colour + store name on the offer card. */
  partner:        string;
  fare_base:      number;
  tip:            number;
  miles:          number;
  status:         TripStatus;
  current_step:   number;
  created_at:     string;
  items?:         TripItem[];
}

export interface TripItem {
  id:        string;
  trip_id:   string;
  name:      string;
  category:  string;
  qty:       number;
  price:     number;
  barcode:   string | null;
  aisle:     string | null;
  status:    TripItemStatus;
}

export interface Profile {
  id:                string;
  username:          string | null;
  email:             string | null;
  rating:            number;
  total_deliveries:  number;
}
