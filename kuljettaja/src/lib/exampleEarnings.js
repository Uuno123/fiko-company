import { routeKm } from '../../../frontend/src/lib/deliveryTime'
import { addDays, startOfDay } from './dates'

// ESIMERKKIKEIKAT Ansioihin ja Keikkoihin yli vuodelta (käyttäjän pyyntö 27.12.2026).
// Vain kehitysversiossa: kauppaan menevä sovellus näyttää aina oikeat keikat.
// Oikeat keikat kehitysversioon: vaihda arvoksi false.
export const EXAMPLE_EARNINGS = __DEV__

// Esimerkkiarvosana 4,9 (120) kehitysversioon, kunnes oikeita arvosteluja on.
export const EXAMPLE_RATING = { rating_sum: 588, rating_count: 120 }
// Alueen tilanne etusivulle (käyttäjän pyyntö 28.12.2026), sama muoto kuin courier_area_demand.
export const EXAMPLE_DEMAND = { level: 'busy', orders_30min: 4, waiting: 0 }
// [nimi, tähdet, päiviä sitten, kommentti]
const REVIEWS = [
  ['Maria K.', 5, 0, 'Nopea toimitus, ruoka oli vielä kuumaa.'],
  ['Juho L.', 5, 1, ''],
  ['Emilia S.', 5, 1, 'Ystävällinen kuljettaja, kiitos!'],
  ['Antti R.', 4, 2, 'Kaikki hyvin, mutta löysi oven vasta toisella yrityksellä.'],
  ['Sanna V.', 5, 4, ''],
  ['Mikko H.', 5, 5, 'Jätti kassin oven taakse niin kuin pyysin.'],
  ['Laura N.', 5, 6, ''],
  ['Ville T.', 5, 8, 'Tuli jopa etuajassa.'],
]
export const exampleReviews = () => REVIEWS.map(([name, stars, ago, comment], index) => ({ id: String(index), name, stars, comment, at: addDays(new Date(), -ago) }))

// Keikkoja päivässä, tänään ensin. 0 = vapaapäivä.
const THREE_WEEKS = [3, 6, 5, 0, 4, 2, 3, 5, 6, 4, 3, 0, 2, 4, 6, 5, 4, 0, 3, 5, 4]
const PER_DAY = Array.from({ length: 20 }, () => THREE_WEEKS).flat()
export const EXAMPLE_DELIVERIES = PER_DAY.reduce((sum, count) => sum + count, 0)
// [nimi, katu, lat, lng]. Pisteet ovat suuntaa antavia.
const PLACES = [
  ['Burger Talli', 'Kauppakatu 30', 62.8921, 27.6781],
  ['Pizzeria Romano', 'Tulliportinkatu 12', 62.8908, 27.6752],
  ['Sushi Kuu', 'Kauppakatu 45', 62.8934, 27.6818],
  ['Thai Orkidea', 'Vuorikatu 22', 62.8896, 27.6791],
  ['Kebab Kulma', 'Asemakatu 8', 62.8941, 27.6739],
  ['Taco Piha', 'Käsityökatu 27', 62.8913, 27.6836],
  ['Curry House', 'Hatsalankatu 19', 62.8886, 27.6761],
]
const STREETS = [
  ['Puijonkatu 15', 62.8962, 27.6752],
  ['Tulliportinkatu 33', 62.8915, 27.6722],
  ['Savonkatu 21', 62.8967, 27.6842],
  ['Haapaniemenkatu 8', 62.8861, 27.6742],
  ['Niiralankatu 14', 62.8855, 27.6601],
  ['Suokatu 27', 62.8902, 27.6669],
  ['Minna Canthin katu 40', 62.8931, 27.6903],
]
const ITEMS = [
  [[2, 'Juustohampurilainen'], [1, 'Bataattiranskalaiset'], [2, 'Coca-Cola 0,5 l']],
  [[1, 'Pepperonipizza'], [1, 'Valkosipulileipä']],
  [[1, 'Päivän lounas']],
]
const PRICES = [380, 450, 520, 299, 610, 420, 349, 575, 490, 399]

// Samat kentät kuin oikeilla keikoilla (toGig, earnings.js). payDayOf(päivä)
// kertoo, milloin sen päivän keikat maksetaan: menneet on maksettu.
export function exampleEarnings(payDayOf) {
  const today = startOfDay(new Date())
  return PER_DAY.flatMap((count, ago) => {
    const day = addDays(today, -ago)
    const payDay = payDayOf(day)
    // Samat arvostelut kuin Arvostelut-sivulla, saman päivän keikoille.
    const reviews = exampleReviews().filter((review, n) => REVIEWS[n][2] === ago)
    return Array.from({ length: count }, (_, i) => {
      const [restaurant, restaurantStreet, fromLat, fromLng] = PLACES[(ago + i * 2) % PLACES.length]
      const [street, lat, lng] = STREETS[(ago * 2 + i) % STREETS.length]
      const points = { from: { lat: fromLat, lng: fromLng }, to: { lat, lng } }
      const deliveredAt = new Date(day)
      deliveredAt.setHours(20, 40 - i * 47 - ((ago * 7 + i * 3) % 11))
      return {
        id: `esimerkki-${ago}-${i}`,
        number: String(2900 - ago * 6 - i).padStart(4, '0'),
        restaurant,
        restaurantStreet,
        street,
        points,
        agreedAt: new Date(deliveredAt.getTime() - (24 + ((ago + i) % 9)) * 60_000),
        pickedUpAt: new Date(deliveredAt.getTime() - (9 + ((ago + i) % 7)) * 60_000),
        deliveredAt,
        km: routeKm(points.from, points.to),
        items: ITEMS[(ago + i) % ITEMS.length].map(([quantity, name]) => ({ quantity, name })),
        review: reviews[i] ?? null,
        cents: PRICES[(ago * 3 + i) % PRICES.length],
        paidAt: payDay < today ? payDay : null,
      }
    })
  })
}
