-- Yksi käynnissä oleva tilaus per ravintola (käyttäjän pyyntö 12.12.2026):
-- asiakas ei voi tilata samasta ravintolasta, ennen kuin edellinen tilaus
-- sieltä on valmis tai peruttu. Eri ravintoloista saa tilata samaan aikaan.
-- Kassa tarkistaa saman ennen maksua; tämä on varmistus tietokannassa.

create or replace function public.prevent_parallel_restaurant_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.customer_id is null then
    return new;
  end if;
  -- Kaksi samanaikaista lähetystä samalta asiakkaalta jonoon.
  perform pg_advisory_xact_lock(hashtext('order:' || new.customer_id::text || ':' || new.restaurant_id::text));
  if exists (
    select 1
    from public.orders o
    where o.customer_id = new.customer_id
      and o.restaurant_id = new.restaurant_id
      and (
        o.status in ('awaiting_courier', 'pending', 'confirmed', 'preparing', 'ready')
        or o.courier_status in ('assigned', 'at_restaurant', 'picked_up')
      )
  ) then
    raise exception 'active_order_same_restaurant' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_one_active_per_restaurant on public.orders;
create trigger orders_one_active_per_restaurant
  before insert on public.orders
  for each row execute function public.prevent_parallel_restaurant_order();
