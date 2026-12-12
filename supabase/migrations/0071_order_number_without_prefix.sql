-- Tilausnumero ilman nimeä (käyttäjän pyyntö 12.12.2026: "poista sana fiko
-- kaikkialta"). Uudet tilaukset: #0100, #0101 ... Vanhat FIKO-/DELIVO-alkuiset
-- numerot muutetaan samaan muotoon (tuotannossa vain testitilauksia).
-- Numerot tulevat yhteisestä sekvenssistä, joten etuliitteen poisto ei
-- tuota päällekkäisiä numeroita.

alter table public.orders
  alter column order_number
  set default ('#' || lpad(nextval('public.order_number_seq')::text, 4, '0'));

update public.orders
set order_number = '#' || regexp_replace(order_number, '^[A-Za-z]+-', '')
where order_number ~ '^[A-Za-z]+-';
