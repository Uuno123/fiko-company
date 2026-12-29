// Rekisteröityneet asiakkaat, viimeksi tilannut ensin. Keksittyjä esimerkkejä, kunnes
// HQ hakee oikeat tietokannasta. Nimet ja numerot eivät ole oikeiden ihmisten.
// state: active, new = rekisteröityi tänään, blocked = estetty (reason kertoo miksi)
// orders, cents: tilaukset ja ruokien hinta yhteensä. refunds, refundCents: hyvitykset.
const KNOWN = [
  ['Aino Rantanen', 'Särkiniementie 8 A 14, 70700 Kuopio', '0105'],
  ['Joonas Miettinen', 'Tulliportinkatu 27 B 6, 70100 Kuopio', '0111'],
  ['Petri Hakala', 'Kauppakatu 30 C 21, 70110 Kuopio', '0129'],
  ['Emilia Karhu', 'Niiralankatu 4 A 2, 70600 Kuopio', '0188'],
]
const FIRST = ['Helmi', 'Oliver', 'Venla', 'Leo', 'Siiri', 'Eetu', 'Kaisa', 'Niko', 'Anni', 'Matias', 'Tiina', 'Samuel', 'Ella', 'Jari', 'Minna', 'Aleksi']
const LAST = ['Koponen', 'Laitinen', 'Ahonen', 'Nieminen', 'Turunen', 'Salmi', 'Jokela', 'Heinonen', 'Lehto', 'Pesonen', 'Saarinen']
const STREETS = ['Puijonkatu', 'Suokatu', 'Hapelähteenkatu', 'Minna Canthin katu', 'Untamonkatu', 'Kirkkokatu', 'Asemakatu']
const REFUNDS = { 4: 490, 7: 1290, 19: 350, 33: 1490, 50: 690 }

const dayOf = (ago) => new Date(2026, 11, 29 - ago)
const day = (ago) => `${dayOf(ago).getDate()}.${dayOf(ago).getMonth() + 1}.`

const TODAY = 12
const NEW = 4

function customer(i) {
  const name = KNOWN[i]?.[0] ?? `${FIRST[i % FIRST.length]} ${LAST[(i * 3 + Math.floor(i / 16)) % LAST.length]}`
  const isNew = i >= TODAY && i < TODAY + NEW
  const ago = Math.max(0, 1 + Math.floor((i - TODAY - NEW) / 2))
  const orders = isNew ? 0 : i < TODAY ? 3 + ((i * 5) % 22) : i % 9 === 4 ? 0 : 1 + ((i * 7) % 12)
  const since = isNew ? 0 : Math.min(57, orders === 0 ? ago : ago + 5 + ((i * 7) % 20))
  return {
    id: `a${i + 1}`,
    name,
    phone: `040 555 ${KNOWN[i]?.[2] ?? 1000 + i}`,
    email: `asiakas${i + 1}@example.com`,
    address: KNOWN[i]?.[1] ?? `${STREETS[i % STREETS.length]} ${1 + ((i * 5) % 38)}, 70100 Kuopio`,
    state: isNew ? 'new' : 'active',
    since: `${day(since)}2026`,
    last: orders === 0 ? `Rekisteröityi ${isNew ? 'tänään' : day(since)}` : `Viimeksi ${ago === 1 ? 'eilen' : day(ago)}`,
    orders,
    cents: orders * (1650 + ((i * 37) % 600)),
    refunds: REFUNDS[i] ? 1 : 0,
    refundCents: REFUNDS[i] ?? 0,
  }
}

export const EXAMPLE_CUSTOMERS = [
  ...Array.from({ length: 128 }, (_, i) => customer(i)),
  { ...customer(128), state: 'blocked', reason: 'Pyysi kolme kertaa hyvityksen ruoasta, joka oli toimitettu oikein.', last: 'Estetty 18.12.', refunds: 2, refundCents: 3180 },
]

// Tänään tilanneet, esimerkkitilauksia varten.
export const ORDERED_TODAY = EXAMPLE_CUSTOMERS.slice(0, TODAY)
