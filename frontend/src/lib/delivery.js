import { DELIVERY_BID } from './deliveryTime.js'
import { CHEAPEST_COURIER_CENTS } from './demoCouriers.js'

// Kuljetusmaksu ei ole enää kiinteä: kuljettajat tarjoavat hinnan tilauksen
// jälkeen ja asiakas valitsee (migraatio 0058). Korteissa ja ravintolasivulla
// näytetään haarukka yhdestä paikasta.
const euros = (cents) => (cents / 100).toFixed(2).replace('.', ',')
export const DELIVERY_PRICE_RANGE = `${euros(DELIVERY_BID.minCents)}–${euros(DELIVERY_BID.maxCents)} €`
// Lyhyt muoto hakutuloksiin: "alk. 1,99 €" (käyttäjän pyyntö 8.12.2026).
// Premium-kuljetus (8.12.2026): kiinteä lisämaksu kuljettajalle, sama kuin backendissä.
export const PREMIUM_FEE_CENTS = 199
// 23.12.2026: halvimman saatavilla olevan kuljettajan hinta (lib/demoCouriers.js).
export const DELIVERY_PRICE_FROM = `alk. ${euros(CHEAPEST_COURIER_CENTS)} €`
// Asiakkaan palvelumaksu tilausta kohden (0,99 €, käyttäjä 26.12.2026) - sama arvo oltava backendin payments.js:ssä.
export const SERVICE_FEE_CENTS = 99

// Noudossa ei ole palvelumaksua (käyttäjä 26.12.2026). mode: 'delivery' | 'pickup'.
// Sama sääntö backendissä (routes/payments.js).
export function serviceFeeFor(mode) {
  return mode === 'pickup' ? 0 : SERVICE_FEE_CENTS
}

// Arvio näytetään haarukkana eikä yhtenä lukuna: ravintolan antama
// pickup_estimate_minutes on arvio, ja yksi tarkka minuuttiluku lupaisi
// tarkkuutta jota siinä ei ole. Haarukan leveys on esitystapa, ei dataa -
// alaraja on aina ravintolan oma arvio.
const ETA_WINDOW_MINUTES = 10

// Arvioidun toimitusajan yläraja minuutteina (sama ikkuna kuin formatEtaRange).
export function etaUpperMinutes(minutes) {
  return minutes ? minutes + ETA_WINDOW_MINUTES : null
}

export function formatEtaRange(minutes) {
  if (!minutes) return null
  // Ajatusviiva (–) aikavälissä, ei tavuviivaa.
  return `${minutes}–${minutes + ETA_WINDOW_MINUTES} min`
}

// Yksi arvioitu toimitusaika aikavälin sijaan, esim. "20 min" (käyttäjän pyyntö
// 9.12.2026): välin keskikohta.
export function formatEta(minutes) {
  if (!minutes) return null
  return `${Math.round(minutes + ETA_WINDOW_MINUTES / 2)} min`
}
