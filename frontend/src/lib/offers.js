// Ravintolan tarjousmerkki (siirretty RestaurantCardista 4.11.2026, jotta
// ravintolasivu näyttää saman tarjouksen kuin etusivun kortti).
// Tarjousmerkit käyttäjän mallikuvan mukaan (2.11.2026): iso arvo ja pieni
// selite. Kokeilussa kaksi tyyliä: badgeStyle="corner" (kulmalappu kuvan
// vasemmassa yläkulmassa) tavallisilla riveillä ja "sticker" (pyöreä tarra
// oikeassa reunassa) nostoriveillä (DealsRow). Vain oikeita tarjouksia: koodit
// toimivat kassalla (Cart.jsx PROMO_CODES, backendin payments.js). Ilmaisesta
// kuljetuksesta ei merkkiä - se näkyy tietorivillä tekstinä.
// variant: merkin tyyli ja ikoni (käyttäjän pyyntö 7.11.2026: ei samaa toistoa):
// hot = täysi oranssi, soft = vaalea oranssi, new = tumma (uusille asiakkaille),
// pickup = vihreä (nouto).
export const OFFER_BADGES = [
  // SUURTILAUS: 30 %, enintään 7 €.
  { value: '−30%', note: 'max 7 €', text: '−30 % tilauksesta (max 7 €)', amount: '−30 %', detail: 'tilauksesta · max 7 €', tone: 'orange', variant: 'hot' },
  // BIDROP10
  { value: '−10%', note: 'tilauksesta', text: '−10 % tilauksesta', amount: '−10 %', detail: 'tilauksesta', tone: 'orange', variant: 'soft' },
  // TERVETULOA: 40 % ensimmäisestä tilauksesta, enintään 10 €.
  { value: '−40%', note: 'eka tilaus', text: '−40 % eka tilaus (max 10 €)', amount: '−40 %', detail: 'eka tilaus · max 10 €', tone: 'black', variant: 'new' },
  // NOUTO15: 15 % noutotilauksista.
  { value: '−15%', note: 'noudosta', text: '−15 % noudosta (max 5 €)', amount: '−15 %', detail: 'noudosta · max 5 €', tone: 'black', variant: 'pickup' },
]

// McDonald'sin merkki sama kuin sen kuvassa oleva -20 % (käyttäjä 30.12.2026).
// Esimerkkitarjous: 20 %:n alennusta ei vielä ole kassalla eikä backendissä.
const MCDONALDS_BADGE = { value: '−20%', note: 'valituista', text: '−20 % valituista', amount: '−20 %', detail: 'valituista', tone: 'orange', variant: 'hot' }

// Sama ravintola saa aina saman merkin. Jokaisella ravintolalla on tarjous
// (käyttäjä 16.12.2026: "jokaiseen joku tarjous", hetken oli vain osalla).
// Teksti enintään "−30 % tilauksesta (max 7 €)" pituinen.
export function offerBadge(restaurant) {
  const key = String(restaurant.id ?? restaurant.name ?? '')
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  // Tarjous vain osalla ravintoloista, McDonald'silla aina (käyttäjä 22.12.2026).
  if (/mcdonald/i.test(restaurant.name ?? '')) return MCDONALDS_BADGE
  if (hash % 4 !== 0) return null
  return OFFER_BADGES[Math.floor(hash / 5) % OFFER_BADGES.length]
}
