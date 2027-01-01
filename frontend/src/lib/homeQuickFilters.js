import { offerBadge } from './offers.js'
import { searchRestaurants } from './searchEngine.js'

// Ruokakategoriat pelkkänä tekstinä Tarjoukset-napin vieressä (käyttäjä 1.1.2027).
// Hakusana osuu samoin kuin haussa; category = täsmälleen tämä kategoria.
const food = (label, { term, category }) => ({
  id: `food-${label.toLowerCase()}`,
  label,
  food: true,
  title: label,
  empty: 'Ei ravintoloita tässä kategoriassa juuri nyt.',
  test: category ? (r) => r.category === category : (r) => searchRestaurants([r], term).length > 0,
})

const FOOD_FILTERS = [
  food('Pizzat', { term: 'pizza' }),
  food('Burgerit', { category: 'Burgerit' }),
  food('Kebab', { term: 'kebab' }),
  food('Sushit', { term: 'sushi' }),
  food('Siivet', { term: 'siivet' }),
  food('Pastat', { category: 'Italialainen' }),
  food('Tacot', { category: 'Tacot' }),
  food('Salaatit', { category: 'Salaatit' }),
  food('Aamiainen', { category: 'Aamiainen' }),
  food('Kiinalainen', { category: 'Kiinalainen' }),
  food('Intialainen', { category: 'Intialainen' }),
  food('Kotiruoka', { category: 'Kotiruoka' }),
]

// Puhelimen pääsivun pikasuodattimet kategorioiden alla (käyttäjän mallikuva 1.1.2027).
// title = suodatetun listan otsikko, empty = teksti tyhjälle listalle.
export const HOME_QUICK_FILTERS = [
  {
    id: 'deals',
    label: 'Tarjoukset',
    title: 'Tarjoukset juuri nyt',
    empty: 'Ei tarjouksia juuri nyt.',
    test: (r) => r.is_open !== false && Boolean(offerBadge(r)),
  },
  ...FOOD_FILTERS,
  {
    id: 'free',
    label: 'Ilmainen toimitus',
    title: 'Ilmaiset kuljetukset',
    empty: 'Ei ilmaisia kuljetuksia juuri nyt.',
    deliveryOnly: true,
    test: (r) => Boolean(r.free_delivery),
  },
  {
    id: 'favorites',
    label: 'Suosikit',
    title: 'Omat suosikit',
    empty: 'Ei vielä suosikkeja. Paina ravintolan sydäntä, niin se tulee tähän.',
    signedInOnly: true,
    test: (r, favoriteIds) => favoriteIds.has(r.id),
  },
]
