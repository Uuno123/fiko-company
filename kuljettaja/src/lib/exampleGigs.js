import { haversineKm } from '../../../frontend/src/lib/deliveryTime'
import { suitableGigs } from './trip'

// ESIMERKKIKEIKAT, kunnes oikeat kytketään (courier_bid_requests, 0058).
// Lyhyitä matkoja vain Neulamäessä (käyttäjä 28.12.2026). from = ravintola, to =
// asiakas, oikeilla kaduilla. haggles: asiakas ehdottaa ensin omaa hintaansa.
const AREA = '70150 Kuopio'
const CENTER = { lat: 62.8888, lng: 27.6094 }
const NEAR_KM = 1.5
// Hinnasta pitää sopia tässä ajassa asiakkaan tilauksesta (käyttäjä 28.12.2026).
// Uusi tarjous ei aloita aikaa alusta.
const BIDDING_MS = 2 * 60_000
const EXAMPLES = [
  {
    name: 'Hesburger',
    street: 'Juontotie 3',
    from: { lat: 62.8836, lng: 27.609 },
    to: { lat: 62.882, lng: 27.6038 },
    prepMin: 12,
    haggles: true,
    items: [
      [2, 'Kanaburger-ateria'],
      [1, 'Juustohampurilainen'],
      [1, 'Bataattiranskalaiset'],
      [2, 'Coca-Cola 0,5 l'],
    ],
  },
  {
    name: 'Kickin Korean',
    street: 'Neulamäentie 12',
    from: { lat: 62.8874, lng: 27.6133 },
    to: { lat: 62.8871, lng: 27.6066 },
    prepMin: 8,
    haggles: true,
    items: [
      [2, 'Korean fried chicken'],
      [1, 'Kimchi-ranskalaiset'],
      [2, 'Coca-Cola 0,5 l'],
    ],
  },
  {
    name: 'Itsudemo',
    street: 'Petkelkuja 2',
    from: { lat: 62.8834, lng: 27.6154 },
    to: { lat: 62.8876, lng: 27.6026 },
    prepMin: 10,
    haggles: false,
    items: [
      [2, 'Lohinigiri'],
      [2, 'Avokadomaki'],
      [1, 'Misokeitto'],
    ],
  },
]
// Samassa muodossa kuin kassa tallentaa ne (delivery_notes).
const NOTES = [
  'Kerrostalo, 2. krs · ovikoodi 4521 · Soita, kun olet alaovella',
  'Jätä ovelle - Kerrostalo, 3. krs · ovikoodi 1234 · Älä soita ovikelloa, vauva nukkuu',
  'Jätä ovelle - Kerrostalo, 1. krs',
]
// Keksitty numero ravintolalle ja asiakkaalle.
const PHONE = '+358400000000'
const FIRST_ORDER = 1042
const START_CENTS = 450
const ON_THE_WAY_CENTS = 350

const move = (point, [lat, lng]) => ({ lat: point.lat + lat, lng: point.lng + lng })

function exampleGig(example, index, restaurant, dropoff) {
  return {
    id: `${Date.now()}-${index}`,
    orderNumber: FIRST_ORDER + index,
    restaurant,
    // Ennen hyväksyntää vain alue, kuten palvelimelta (courier_bid_requests, 0058).
    dropoff: { ...dropoff, area: AREA },
    items: example.items.map(([quantity, name]) => ({ quantity, name })),
    prepMin: example.prepMin,
    haggles: example.haggles,
    status: 'new',
    bidCents: START_CENTS,
    customerCents: null,
    bidAt: null,
    answerAt: null,
    readyAt: null,
    // Esimerkissä asiakas tilaa juuri nyt. Oikeilla keikoilla bidding_expires_at (0058).
    expiresAt: Date.now() + BIDDING_MS,
  }
}

// Asiakkaan tarkat tiedot, kun hinnasta on sovittu.
export function agreedDropoff({ orderNumber }) {
  const index = orderNumber - FIRST_ORDER
  return { address: `Esimerkkikatu ${12 + index} B 14, ${AREA}`, customer: 'Maija Virtanen', phone: PHONE, notes: NOTES[index % NOTES.length] }
}

// Esimerkkikeikka alkaa Neulamäestä, vaikka puhelin olisi muualla. null = puhelin on jo siellä.
export const exampleStart = (position) => (haversineKm(position, CENTER) > NEAR_KM ? CENTER : null)

export function exampleGigs(ctx, count) {
  const gigs = EXAMPLES.map((example, index) => exampleGig(example, index, { name: example.name, address: `${example.street}, ${AREA}`, phone: PHONE, ...example.from }, example.to))
  return suitableGigs(gigs, ctx).slice(0, count)
}

// Toinen keikka, joka tulee samaan aikaan tai kesken matkan. Ravintolan ja asiakkaan
// paikat ovat siirtymiä ensimmäisestä. Sopiva sopii kaikilla kulkuneuvoilla.
const FITS = { from: [-0.004, 0.0021], to: [0.0005, -0.004], prepLess: 3 }
const ELSEWHERE = { from: [-0.004, -0.009], to: [0.002, 0.012], prepLess: 0 }

function exampleSecond(chosen, { from, to, prepLess }) {
  const restaurant = { name: EXAMPLES[2].name, address: `Petkelkuja 2, ${AREA}`, phone: PHONE, ...move(chosen.restaurant, from) }
  return { ...exampleGig(EXAMPLES[2], 5, restaurant, move(chosen.dropoff, to)), prepMin: chosen.prepMin - prepLess, bidCents: ON_THE_WAY_CENTS }
}

export const exampleOnTheWay = (chosen) => exampleSecond(chosen, FITS)
export const exampleElsewhere = (chosen) => exampleSecond(chosen, ELSEWHERE)
