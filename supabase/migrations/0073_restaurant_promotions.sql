-- Markkinointi (12.12.2026): ravintola ottaa käyttöön
--   banner        = mainosbanneri-nosto etusivulla, 29,99 € / viikko
--   free_delivery = ilmainen kuljetus asiakkaalle, ravintolalle 3,00 € / kuljetus
-- Rivi on käynnissä, kun starts_at <= now() ja (ends_at on null tai > now()).
-- Lopetus = ends_at asetetaan nykyhetkeen. Hinnat lukitaan tauluun, jotta
-- laskutus tietää mihin hintaan nosto otettiin.
create table if not exists public.restaurant_promotions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  kind text not null check (kind in ('banner', 'free_delivery')),
  price_cents integer not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  constraint restaurant_promotions_price_check check (
    (kind = 'banner' and price_cents = 2999 and ends_at is not null)
    or (kind = 'free_delivery' and price_cents = 300)
  )
);

create index if not exists restaurant_promotions_restaurant_idx
  on public.restaurant_promotions (restaurant_id, kind, ends_at);

alter table public.restaurant_promotions enable row level security;

-- Asiakkaat näkevät käynnissä olevat nostot (banneri etusivulla, ilmainen kuljetus).
drop policy if exists "Anyone can view promotions" on public.restaurant_promotions;
create policy "Anyone can view promotions"
  on public.restaurant_promotions for select
  to anon, authenticated
  using (true);

drop policy if exists "Owners can start promotions" on public.restaurant_promotions;
create policy "Owners can start promotions"
  on public.restaurant_promotions for insert
  to authenticated
  with check (
    starts_at <= now() + interval '1 minute'
    and exists (
      select 1 from public.restaurant_owners ro
      where ro.restaurant_id = restaurant_promotions.restaurant_id and ro.owner_id = auth.uid()
    )
  );

-- Omistaja voi vain lopettaa (ends_at nykyhetkeen), ei muuttaa hintaa tai jatkaa.
drop policy if exists "Owners can end promotions" on public.restaurant_promotions;
create policy "Owners can end promotions"
  on public.restaurant_promotions for update
  to authenticated
  using (
    exists (
      select 1 from public.restaurant_owners ro
      where ro.restaurant_id = restaurant_promotions.restaurant_id and ro.owner_id = auth.uid()
    )
  )
  with check (ends_at is not null and ends_at <= now() + interval '1 minute');

create or replace function public.restaurant_promotions_lock_fields()
returns trigger
language plpgsql
as $$
begin
  if new.restaurant_id <> old.restaurant_id or new.kind <> old.kind
     or new.price_cents <> old.price_cents or new.starts_at <> old.starts_at then
    raise exception 'Only ends_at can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists restaurant_promotions_lock_fields on public.restaurant_promotions;
create trigger restaurant_promotions_lock_fields
  before update on public.restaurant_promotions
  for each row execute function public.restaurant_promotions_lock_fields();

-- Oikeudet (Supabase ei anna niitä uusille tauluille automaattisesti).
grant select on public.restaurant_promotions to anon, authenticated;
grant insert (restaurant_id, kind, price_cents, ends_at) on public.restaurant_promotions to authenticated;
grant update (ends_at) on public.restaurant_promotions to authenticated;
