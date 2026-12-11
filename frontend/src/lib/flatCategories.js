import { listPageHref } from './listPage.js'

// Flätit kategoriakuvakkeet (käyttäjän kuvat 11.12.2026): etusivun kategoriarivi
// ja työpöydän sivupalkki. Nimi, kuvake ja kategoria, johon ruutu vie. Pikaruoka vie
// toistaiseksi burgereihin (ei omaa kategoriaa).
const TILES = [
  { label: 'Pizza', icon: '/category-pizza-flat.webp', category: 'Kebab & Pizza' },
  { label: 'Pikaruoka', icon: '/category-fastfood-flat.webp', category: 'Burgerit' },
  // scale: täyteläinen kuva pienemmäksi, jotta näyttää yhtä isolta kuin muut.
  { label: 'Hampurilaiset', icon: '/category-burger-flat.webp', category: 'Burgerit', scale: 0.8 },
  { label: 'Kana', icon: '/category-chicken-flat.webp', category: 'Wingsit', scale: 0.82 },
  { label: 'Aasialainen', icon: '/category-asian-flat.webp', category: 'Aasialainen' },
  // Sushilla ei omaa kategoriaa: listasivu haulla 'sushi'.
  { label: 'Sushi', icon: '/category-sushi-flat.webp', to: '/haku?q=sushi&rivi=Sushi' },
  { label: 'Italialainen', icon: '/category-italian-flat.webp', category: 'Italialainen' },
  { label: 'Meksikolainen', icon: '/category-mexican-flat.webp', category: 'Tacot' },
  { label: 'Kreikkalainen', icon: '/category-greek-flat.webp', category: 'Kreikkalainen' },
]

export const FLAT_CATEGORY_TILES = TILES.map((tile) => ({
  ...tile,
  href: tile.to ?? listPageHref(tile.category, tile.label),
}))
