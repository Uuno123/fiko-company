import { listPageHref } from './listPage.js'

// Flätit kategoriakuvakkeet (käyttäjän kuvat 11.12.2026): etusivun kategoriarivi
// ja työpöydän sivupalkki. Nimi, kuvake ja kategoria, johon ruutu vie.
// Ilmainen kuljetus vie samaan listaan kuin etusivun Ilmaiset kuljetukset -rivi.
// scale: kuvat tasattu näkyvän pinta-alan mukaan (käyttäjä 23.12.2026):
// täyteläiset pienemmiksi, ohuet isommiksi.
const TILES = [
  // Järjestys käyttäjän ohjeen mukaan (23.12.2026). Aasia, Vartaat ja Ilmainen
  // kuljetus poistettu samana päivänä; scale: kuvan koon hienosäätö.
  { label: 'Pizzat', icon: '/category-pizza-flat-4.webp', category: 'Kebab & Pizza', scale: 1 },
  { label: 'Burgerit', icon: '/category-burger-flat-4.webp', category: 'Burgerit', scale: 1 },
  { label: 'Kebab', icon: '/category-kebab-flat-4.webp', to: '/haku?q=kebab&rivi=Kebab', scale: 1 },
  { label: 'Sushit', icon: '/category-sushi-flat-4.webp', to: '/haku?q=sushi&rivi=Sushit', scale: 1 },
  { label: 'Pastat', icon: '/category-pasta-flat-4.webp', category: 'Italialainen', scale: 1 },
  { label: 'Siivet', icon: '/category-chicken-flat-4.webp', to: '/haku?q=siivet&rivi=Siivet', scale: 1 },
  { label: 'Burritot', icon: '/category-burrito-flat-4.webp', category: 'Tacot', scale: 1 },
]

const withHref = (tile) => ({ ...tile, href: tile.to ?? listPageHref(tile.category, tile.label) })

// Omat piirrokset: julkaistu versio ja tietokoneen sivupalkki.
export const OWN_CATEGORY_TILES = TILES.map(withHref)

// Puhelimessakin omat piirrokset: emojimaiset kuvakkeet poistettu (käyttäjä 31.12.2026).
export const FLAT_CATEGORY_TILES = OWN_CATEGORY_TILES
