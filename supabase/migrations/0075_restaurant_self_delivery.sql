-- Oma kuljetus (12.12.2026): ravintola voi hoitaa toimitukset itse. Silloin
-- Bidropin kuljettajia ei tarvita; ravintola määrää oman kuljetusmaksun,
-- toimitusalueen (km ravintolasta) ja arvioidun toimitusajan.
alter table public.restaurants
  add column if not exists self_delivery boolean not null default false,
  add column if not exists self_delivery_fee_cents integer not null default 0
    check (self_delivery_fee_cents between 0 and 2000),
  add column if not exists self_delivery_radius_km numeric(4, 1) not null default 5
    check (self_delivery_radius_km > 0 and self_delivery_radius_km <= 50),
  add column if not exists self_delivery_minutes integer not null default 40
    check (self_delivery_minutes between 10 and 180);
