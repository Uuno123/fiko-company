-- Premium-kuljetus kassalla (käyttäjän pyyntö 8.12.2026): asiakas maksaa
-- kiinteän lisämaksun (1,99 €), joka menee kuljettajalle, ja tilaus on
-- etusijalla kuljettajille. Lisämaksu ei ole osa total_cents-summaa (ruoka +
-- palvelumaksu - alennus); backend veloittaa sen PaymentIntentin metadatasta.
alter table public.orders
  add column if not exists delivery_premium boolean not null default false,
  add column if not exists premium_fee_cents integer not null default 0
    check (premium_fee_cents >= 0 and premium_fee_cents <= 2000);
