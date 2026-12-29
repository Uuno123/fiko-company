-- Bidrop: verkkosivun Mapbox-karttojen käyttöraja.
--
-- Mapboxissa ei ole omaa kattorajaa, joten sivu kysyy täältä luvan ennen jokaista
-- Mapbox-karttaa. Kun raja on täynnä (tai tätä funktiota ei ole), sivu näyttää
-- ilmaisen OpenFreeMap-kartan. Asiakas ei jää koskaan ilman karttaa.
--   - 4000 karttaa 31 päivän aikana. Kortittoman Mapbox-tilin raja on 5000
--     kuukaudessa, ja loput jäävät kuljettajasovellukselle. Liukuva 31 päivää
--     pitää, alkoipa Mapboxin kuukausi minä päivänä tahansa.
--   - 400 karttaa päivässä, jottei yksi päivä vie koko kuukautta.
-- Tämä EI estä sitä, että joku kopioi avaimen sivulta ja käyttää sitä muualla.
-- Siltä suojaa vain se, ettei Mapbox-tilillä ole maksukorttia.

begin;

create table if not exists public.map_loads (
  day date primary key,
  loads int not null default 0
);

-- Ei käytäntöjä: taulua pääsee muuttamaan vain alla olevan funktion kautta.
alter table public.map_loads enable row level security;
revoke all on public.map_loads from anon, authenticated;

create or replace function public.take_map_load()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  c_month constant int := 4000;
  c_day constant int := 400;
  v_today constant date := (now() at time zone 'utc')::date;
  v_month int;
  v_day int;
begin
  -- Yksi kerrallaan, ettei raja ylity yhtäaikaisilla latauksilla.
  perform pg_advisory_xact_lock(hashtext('take_map_load'));

  select coalesce(sum(loads), 0), coalesce(sum(loads) filter (where day = v_today), 0)
  into v_month, v_day
  from public.map_loads
  where day > v_today - 31;

  if v_month >= c_month or v_day >= c_day then
    return false;
  end if;

  insert into public.map_loads (day, loads)
  values (v_today, 1)
  on conflict (day) do update set loads = public.map_loads.loads + 1;
  return true;
end;
$$;

revoke all on function public.take_map_load() from public;
grant execute on function public.take_map_load() to anon, authenticated;

commit;
