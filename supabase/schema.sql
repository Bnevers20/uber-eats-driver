-- Pickup Driver — Supabase schema.
--
-- Paste this into the Supabase SQL editor (or run with the CLI) before
-- pointing the app at a live project. Idempotent; safe to re-run.

create table if not exists profiles (
  id               uuid primary key references auth.users on delete cascade,
  username         text,
  email            text,
  rating           numeric default 4.8,
  total_deliveries int     default 0
);

create table if not exists trips (
  id            uuid primary key default gen_random_uuid(),
  customer_name text not null,
  store_label   text not null,
  fare_base     numeric not null default 9.00,
  tip           numeric not null default 5.00,
  miles         numeric not null default 2.8,
  status        text    not null default 'available',
    -- available | accepted | completed
  current_step  int     not null default 1,
  created_at    timestamptz default now()
);

create table if not exists trip_items (
  id        uuid primary key default gen_random_uuid(),
  trip_id   uuid references trips on delete cascade,
  name      text not null,
  category  text not null,        -- Electronics | Gaming
  qty       int  not null default 1,
  price     numeric not null,
  barcode   text,
  aisle     text,
  status    text not null default 'pending'
    -- pending | verified | substituted | unavailable
);

-- ── Seed (Sarah Mitchell's electronics trip) ────────────────────────
with t as (
  insert into trips (customer_name, store_label, status, current_step)
  values ('Sarah Mitchell', 'Walmart Supercenter - Fairfield', 'available', 1)
  returning id
)
insert into trip_items (trip_id, name, category, qty, price, barcode, aisle)
select t.id, x.name, x.category, x.qty, x.price, x.barcode, x.aisle from t,
(values
  ('iPad (10.9-inch)',      'Electronics', 1, 349.00, '194253000001', 'E12 - Sec 1'),
  ('Apple Watch Series 10', 'Electronics', 1, 399.00, '194253000002', 'E12 - Sec 2'),
  ('Mac mini (M4)',         'Electronics', 1, 599.00, '194253000003', 'E14 - Sec 1'),
  ('PlayStation 5',         'Gaming',      1, 499.99, '711719000004', 'G3 - Sec 1'),
  ('Xbox Series X',         'Gaming',      1, 499.99, '889842000005', 'G3 - Sec 2')
) as x(name, category, qty, price, barcode, aisle);
