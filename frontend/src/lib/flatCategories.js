import { listPageHref } from './listPage.js'

// Flätit kategoriakuvakkeet (käyttäjän kuvat 11.12.2026): etusivun kategoriarivi
// ja työpöydän sivupalkki. Nimi, kuvake ja kategoria, johon ruutu vie.
// Ilmainen kuljetus vie samaan listaan kuin etusivun Ilmaiset kuljetukset -rivi.
// scale: kuvat tasattu näkyvän pinta-alan mukaan (käyttäjä 23.12.2026):
// täyteläiset pienemmiksi, ohuet isommiksi.
const TILES = [
  { label: 'Pizzat', icon: '/category-pizza-flat-3.webp', category: 'Kebab & Pizza', scale: 1.05 },
  // scale: täyteläinen kuva pienemmäksi, jotta näyttää yhtä isolta kuin muut.
  { label: 'Burgerit', icon: '/category-burger-flat-2.webp', category: 'Burgerit', scale: 0.8 },
  { label: 'Siivet', icon: '/category-chicken-flat-2.webp', category: 'Wingsit', scale: 1 },
  // Aasia poistettu (käyttäjä 23.12.2026).
  // Sushilla ei omaa kategoriaa: listasivu haulla 'sushi'.
  { label: 'Sushit', icon: '/category-sushi-flat-2.webp', to: '/haku?q=sushi&rivi=Sushit', scale: 0.92 },
  { label: 'Pastat', icon: '/category-italian-flat-2.webp', category: 'Italialainen', scale: 1.15 },
  { label: 'Burritot', icon: '/category-mexican-flat-2.webp', category: 'Tacot', scale: 0.95 },
  { label: 'Vartaat', icon: '/category-greek-flat-3.webp', category: 'Kreikkalainen', scale: 1.15 },
  // Rivin lopussa, ettei leveä nimi tee isoa väliä ensimmäiseen näkymään (14.12.2026).
  { label: 'Ilmainen kuljetus', icon: '/category-free-delivery-flat.webp', to: listPageHref('Ilmainen kuljetus', 'Ilmaiset kuljetukset'), scale: 1.05 },
]

export const FLAT_CATEGORY_TILES = TILES.map((tile) => ({
  ...tile,
  href: tile.to ?? listPageHref(tile.category, tile.label),
}))
