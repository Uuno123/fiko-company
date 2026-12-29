-- Bidrop HQ: kuka pääsee ylläpitoon.
--
-- Pääsy vaatii kolme asiaa: tunnuksen ja salasanan, rivin taulussa hq_admins ja
-- puhelimen koodisovelluksen koodin (aal2). Tietokanta tarkistaa ne itse funktiolla
-- is_hq_admin(), joten HQ:n osoite tai pelkkä salasana ei riitä mihinkään.
-- Myöhemmät HQ-taulut ja lukuoikeudet käyttävät samaa funktiota.
--
-- ENNEN AJOA:
--   1. Supabase > Authentication > Users > Add user > Create new user. Laita
--      sähköposti ja pitkä salasana, ja jätä "Auto Confirm User" päälle.
--   2. Kirjoita sama sähköposti tämän tiedoston loppuun kohtaan KIRJOITA-SÄHKÖPOSTISI.
--
-- JOS PUHELIN KATOAA: poista koodisovellus tunnukselta, niin HQ pyytää yhdistämään uuden:
--   delete from auth.mfa_factors
--   where user_id = (select id from auth.users where email = 'sähköpostisi');

begin;

create table if not exists public.hq_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.hq_admins is
  'Bidrop HQ:n käyttäjät. Rivejä lisätään ja poistetaan vain Supabase Studiossa.';

alter table public.hq_admins enable row level security;
revoke all on public.hq_admins from anon, authenticated;
grant select on public.hq_admins to authenticated;

-- Oman rivin näkee jo salasanalla, jotta HQ osaa pyytää koodin. Muiden rivejä ei näe.
drop policy if exists "Admins can view own row" on public.hq_admins;
create policy "Admins can view own row"
  on public.hq_admins
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_hq_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.hq_admins a where a.user_id = (select auth.uid()));
$$;

revoke all on function public.is_hq_admin() from public, anon;
grant execute on function public.is_hq_admin() to authenticated;

do $$
declare
  v_email constant text := 'KIRJOITA-SÄHKÖPOSTISI';
  v_user uuid;
begin
  select id into v_user from auth.users where lower(email) = lower(btrim(v_email));
  if v_user is null then
    raise exception 'Tunnusta "%" ei löydy. Luo se ensin (Authentication > Users > Add user) ja aja tämä uudelleen.', v_email;
  end if;
  insert into public.hq_admins (user_id) values (v_user) on conflict (user_id) do nothing;
end;
$$;

commit;
