-- Tuotteen tarjous (12.12.2026): ravintola asettaa tuotelomakkeesta normaalin
-- hinnan, uuden hinnan ja keston tunteina.
--   price_cents          = hinta, jonka asiakas maksaa (tarjouksessa uusi hinta)
--   original_price_cents = normaali hinta, näytetään yliviivattuna (null = ei tarjousta)
--   offer_ends_at        = milloin tarjous päättyy (null = kunnes ravintola poistaa)
-- Päättyneet tarjoukset palautetaan normaalihintaan minuutin välein (pg_cron,
-- ilmainen Supabasen laajennus).
alter table public.menu_items
  add column if not exists original_price_cents integer,
  add column if not exists offer_ends_at timestamptz;

alter table public.menu_items
  drop constraint if exists menu_items_original_price_check;

alter table public.menu_items
  add constraint menu_items_original_price_check
  check (original_price_cents is null or original_price_cents > price_cents);

create or replace function public.end_expired_menu_offers()
returns void
language sql
security definer
set search_path = public
as $$
  update public.menu_items
  set price_cents = original_price_cents,
      original_price_cents = null,
      offer_ends_at = null
  where original_price_cents is not null
    and offer_ends_at is not null
    and offer_ends_at <= now();
$$;

revoke all on function public.end_expired_menu_offers() from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.unschedule(jobid) from cron.job where jobname = 'end-expired-menu-offers';
select cron.schedule('end-expired-menu-offers', '* * * * *', $$select public.end_expired_menu_offers()$$);
