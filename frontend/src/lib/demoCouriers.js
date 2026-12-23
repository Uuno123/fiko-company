import { formatPrice } from './format.js'
import { DELIVERY_BID } from './deliveryTime.js'

// Kuljettajat ja hinnat (käyttäjä 23.12.2026). DEMO: kuvitteelliset kuljettajat,
// hinnat ja kuvat (public/demo-couriers, pravatar.cc) vain ulkoasua varten.
// ENNEN JULKAISUA vaihdettava oikeaan tietoon tai osio piilotettava: keksityt
// tiedot olisivat kuluttajalain kannalta harhaanjohtavia.
export const DEMO_COURIERS = [
  { name: 'Mikko', reviews: 128, photo: '/demo-couriers/mikko.jpg', priceCents: 290, rating: '4,9', vehicle: 'Pyörä', deliveries: 412, since: '2025' },
  { name: 'Sara', reviews: 96, photo: '/demo-couriers/sara.jpg', priceCents: 340, rating: '4,8', vehicle: 'Auto', deliveries: 268, since: '2026' },
  { name: 'Ville', reviews: 54, photo: '/demo-couriers/ville.jpg', priceCents: 250, rating: '4,7', vehicle: 'Mopo', deliveries: 157, since: '2026' },
  { name: 'Aino', reviews: 31, photo: '/demo-couriers/aino.jpg', priceCents: 390, rating: '5,0', vehicle: 'Auto', deliveries: 89, since: '2026' },
  { name: 'Jere', reviews: 117, photo: '/demo-couriers/jere.jpg', priceCents: 220, rating: '4,6', vehicle: 'Pyörä', deliveries: 334, since: '2025' },
  { name: 'Emma', reviews: 72, photo: '/demo-couriers/emma.jpg', priceCents: 320, rating: '4,9', vehicle: 'Mopo', deliveries: 201, since: '2025' },
].map((courier) => ({ ...courier, price: formatPrice(courier.priceCents) }))

// Ravintolakortin "Kuljettajat alk." = halvimman saatavilla olevan kuljettajan
// hinta (DEMO: yllä oleva lista; oikeassa datassa aktiivisten kuljettajien hinnat).
export const CHEAPEST_COURIER_CENTS = DEMO_COURIERS.length
  ? Math.min(...DEMO_COURIERS.map((courier) => courier.priceCents))
  : DELIVERY_BID.minCents
