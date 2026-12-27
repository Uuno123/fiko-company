-- Bidrop: kuljettaja näkee, keneltä arvostelu on (käyttäjän päätös 27.12.2026).
--
-- Arvostelut-sivulla näkyy asiakkaan nimi muodossa "Maria K.". Nimi tulee
-- tilaukselta. Kuljettaja saa vain omat arvostelunsa eikä koko nimeä.
-- Muut asiakkaat eivät näe arvostelijan nimeä (0063 ennallaan).
-- Ei muuta tauluja eikä rivejä. Vaatii migraation 0062.

begin;

create or replace function public.courier_own_reviews()
returns table (id uuid, stars int, comment text, created_at timestamptz, customer_name text)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.stars, r.comment, r.created_at,
    case when trim(coalesce(o.delivery_name, '')) = '' then 'Asiakas'
         else public.courier_public_name(o.delivery_name) end
  from public.courier_reviews r
  join public.orders o on o.id = r.order_id
  where r.courier_id = auth.uid()
  order by r.created_at desc
  limit 100;
$$;

revoke all on function public.courier_own_reviews() from public, anon;
grant execute on function public.courier_own_reviews() to authenticated;

commit;
