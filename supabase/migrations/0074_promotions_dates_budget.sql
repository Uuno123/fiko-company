-- Markkinoinnin muutos (12.12.2026):
--   banner        = 5,00 € / päivä, päivät valitaan kalenterista (starts_at - ends_at)
--   (ends_at < starts_at = ajastettu nosto peruttu ennen alkua)
--   free_delivery = 3,00 € / kuljetus, päivät pakollisia, lisäksi valinnainen
--                   budjetti (budget_cents, esim. 30000 = 300 €); kun budjetti on
--                   käytetty, ilmainen kuljetus päättyy.
-- Nosto voi alkaa myös tulevana päivänä.
alter table public.restaurant_promotions
  add column if not exists budget_cents integer check (budget_cents is null or budget_cents >= 300);

alter table public.restaurant_promotions
  drop constraint if exists restaurant_promotions_price_check;

alter table public.restaurant_promotions
  add constraint restaurant_promotions_price_check check (
    ends_at is not null
    and (
      (kind = 'banner' and price_cents = 500 and budget_cents is null)
      or (kind = 'free_delivery' and price_cents = 300)
    )
  ) not valid;

drop policy if exists "Owners can start promotions" on public.restaurant_promotions;
create policy "Owners can start promotions"
  on public.restaurant_promotions for insert
  to authenticated
  with check (
    starts_at >= now() - interval '1 day'
    and starts_at <= now() + interval '365 days'
    -- Banneri aikaisintaan 72 h päähän (käyttäjä 12.12.2026).
    and (kind <> 'banner' or starts_at >= now() + interval '72 hours')
    and exists (
      select 1 from public.restaurant_owners ro
      where ro.restaurant_id = restaurant_promotions.restaurant_id and ro.owner_id = auth.uid()
    )
  );

grant insert (restaurant_id, kind, price_cents, starts_at, ends_at, budget_cents)
  on public.restaurant_promotions to authenticated;

-- Lukitukseen myös budjetti: omistaja voi muuttaa vain ends_at (lopetus).
create or replace function public.restaurant_promotions_lock_fields()
returns trigger
language plpgsql
as $$
begin
  if new.restaurant_id <> old.restaurant_id or new.kind <> old.kind
     or new.price_cents <> old.price_cents or new.starts_at <> old.starts_at
     or new.budget_cents is distinct from old.budget_cents then
    raise exception 'Only ends_at can be changed';
  end if;
  return new;
end;
$$;
