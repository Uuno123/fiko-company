import { listPageHref } from './listPage.js'

// Flätit kategoriakuvakkeet (käyttäjän kuvat 11.12.2026): etusivun kategoriarivi
// ja työpöydän sivupalkki. Nimi, kuvake ja kategoria, johon ruutu vie.
// Ilmainen kuljetus vie samaan listaan kuin etusivun Ilmaiset kuljetukset -rivi.
// scale: kuvat tasattu näkyvän pinta-alan mukaan (käyttäjä 23.12.2026):
// täyteläiset pienemmiksi, ohuet isommiksi.
// icon3d: käyttäjän 3D-kuvasarja, puhelimella (30.12.2026). Uusi versio = uusi numero nimeen.
const TILES = [
  // Järjestys käyttäjän ohjeen mukaan (23.12.2026). Aasia, Vartaat ja Ilmainen
  // kuljetus poistettu samana päivänä; scale: kuvan koon hienosäätö.
  { label: 'Pizzat', icon: '/category-pizza-flat-4.webp', icon3d: '/category-pizza-3d-1.webp', category: 'Kebab & Pizza', scale: 1 },
  { label: 'Burgerit', icon: '/category-burger-flat-4.webp', icon3d: '/category-burger-3d-1.webp', category: 'Burgerit', scale: 1 },
  { label: 'Kebab', icon: '/category-kebab-flat-4.webp', icon3d: '/category-kebab-3d-1.webp', to: '/haku?q=kebab&rivi=Kebab', scale: 1 },
  { label: 'Sushit', icon: '/category-sushi-flat-4.webp', icon3d: '/category-sushi-3d-1.webp', to: '/haku?q=sushi&rivi=Sushit', scale: 1 },
  { label: 'Pastat', icon: '/category-pasta-flat-4.webp', icon3d: '/category-pasta-3d-1.webp', category: 'Italialainen', scale: 1 },
  { label: 'Siivet', icon: '/category-chicken-flat-4.webp', icon3d: '/category-wings-3d-1.webp', category: 'Wingsit', scale: 1 },
  { label: 'Burritot', icon: '/category-burrito-flat-4.webp', icon3d: '/category-burrito-3d-1.webp', category: 'Tacot', scale: 1 },
]

export const FLAT_CATEGORY_TILES = TILES.map((tile) => ({
  ...tile,
  href: tile.to ?? listPageHref(tile.category, tile.label),
}))
