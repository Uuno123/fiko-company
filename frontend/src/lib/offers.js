import { DEALS_RESTAURANTS } from './categories.js'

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
  { value: '−30%', note: 'max 7 €', text: '−30 % tilauksesta (max 7 €)', tone: 'orange', variant: 'hot' },
  // BIDROP10
  { value: '−10%', note: 'tilauksesta', text: '−10 % tilauksesta', tone: 'orange', variant: 'soft' },
  // TERVETULOA: 40 % ensimmäisestä tilauksesta, enintään 10 €.
  { value: '−40%', note: 'eka tilaus', text: '−40 % eka tilaus (max 10 €)', tone: 'black', variant: 'new' },
  // NOUTO15: 15 % noutotilauksista.
  { value: '−15%', note: 'noudosta', text: '−15 % noudosta (max 5 €)', tone: 'black', variant: 'pickup' },
]

// Sama ravintola saa aina saman merkin. Vain osalla ravintoloista on tarjous
// (käyttäjä 16.12.2026: "vähennä tarjousten määrää"; 3.11.2026 oli kaikilla):
// Kovimmat tarjoukset -paneelin ravintolat ja noin joka kolmas muu.
// Teksti enintään McDonald'sin "−30 % tilauksesta (max 7 €)" pituinen.
// Burgereilla −30 %.
export function offerBadge(restaurant) {
  const key = String(restaurant.id ?? restaurant.name ?? '')
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const featured = DEALS_RESTAURANTS.includes(restaurant.name)
  if (!featured && Math.floor(hash / 7) % 3 !== 0) return null
  if (restaurant.category === 'Burgerit') return OFFER_BADGES[0]
  return OFFER_BADGES[hash % OFFER_BADGES.length]
}
