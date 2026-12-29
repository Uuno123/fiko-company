-- Kuljettajan haku enintään 2 minuuttia (käyttäjä 29.12.2026, ennen 10).
-- Koskee uusia tilauksia: jo käynnissä oleva haku päättyy vanhan ajan mukaan.
-- Pidä samana kuin frontend/src/lib/deliveryTime.js DELIVERY_BID.biddingMinutes.

begin;

alter table public.dispatch_settings alter column bidding_minutes set default 2;
update public.dispatch_settings set bidding_minutes = 2;

commit;

-- Tarkistus: pitää näkyä 2.
select bidding_minutes from public.dispatch_settings;
