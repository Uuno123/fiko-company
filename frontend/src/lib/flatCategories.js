import { listPageHref } from './listPage.js'

// Flätit kategoriakuvakkeet (käyttäjän kuvat 11.12.2026): etusivun kategoriarivi
// ja työpöydän sivupalkki. Nimi, kuvake ja kategoria, johon ruutu vie.
// Ilmainen kuljetus vie samaan listaan kuin etusivun Ilmaiset kuljetukset -rivi.
// scale: kuvat tasattu näkyvän pinta-alan mukaan (käyttäjä 23.12.2026):
// täyteläiset pienemmiksi, ohuet isommiksi.
// Käyttäjän piirrokset, käytössä kaikkialla (käyttäjä 31.12.2026: "tee siitä pääsivu").
const TILES = [
  { label: 'Pizzat', icon: '/category-pizza-flat-4.webp', category: 'Kebab & Pizza', scale: 1 },
  { label: 'Burgerit', icon: '/category-burger-flat-4.webp', category: 'Burgerit', scale: 1 },
  { label: 'Kebab', icon: '/category-kebab-flat-4.webp', to: '/haku?q=kebab&rivi=Kebab', scale: 1 },
  { label: 'Sushit', icon: '/category-sushi-flat-4.webp', to: '/haku?q=sushi&rivi=Sushit', scale: 1 },
  { label: 'Pastat', icon: '/category-pasta-flat-4.webp', category: 'Italialainen', scale: 1 },
  { label: 'Siivet', icon: '/category-chicken-flat-4.webp', to: '/haku?q=siivet&rivi=Siivet', scale: 1 },
  { label: 'Burritot', icon: '/category-burrito-flat-4.webp', category: 'Tacot', scale: 1 },
]

// Icons8-kuvat: vieritettäessä näkyvät kategoriat korissa ja listasivulla (CategoryPills).
const ICON_TILES = [
  // Kategoriat valittu kuvien mukaan (käyttäjä 31.12.2026): kaikki Icons8:n samaa sarjaa (Windows 11 Color).
  // Lupaehdot (linkki Icons8:aan) tarkistettava ennen avausta.
  { label: 'Pikaruoka', icon: '/category-fries-icons8-1.png', to: '/haku?q=pikaruoka&rivi=Pikaruoka', scale: 0.95 },
  { label: 'Pizzat', icon: '/category-pizza-icons8-1.png', category: 'Kebab & Pizza', scale: 0.95 },
  { label: 'Burgerit', icon: '/category-burger-icons8-1.png', category: 'Burgerit', scale: 0.95 },
  { label: 'Kebab', icon: '/category-wrap-icons8-1.png', to: '/haku?q=kebab&rivi=Kebab', scale: 0.95 },
  { label: 'Sushit', icon: '/category-sushi-icons8-1.png', to: '/haku?q=sushi&rivi=Sushit', scale: 0.95 },
  { label: 'Kana', icon: '/category-chicken-icons8-1.png', to: '/haku?q=siivet&rivi=Kana', scale: 0.95 },
  { label: 'Tacot', icon: '/category-taco-icons8-1.png', category: 'Tacot', scale: 0.95 },
  { label: 'Salaatit', icon: '/category-bowl-icons8-1.png', category: 'Salaatit', scale: 0.95 },
  { label: 'Jälkiruoat', icon: '/category-cake-icons8-1.png', to: '/haku?q=kakku&rivi=J%C3%A4lkiruoat', scale: 0.95 },
  { label: 'Aamiainen', icon: '/category-croissant-icons8-1.png', category: 'Aamiainen', scale: 0.95 },
]

const withHref = (tile) => ({ ...tile, href: tile.to ?? listPageHref(tile.category, tile.label) })

// Omat piirrokset: tietokoneen sivupalkki, puhelimen haku ja tyhjä kori.
export const OWN_CATEGORY_TILES = TILES.map(withHref)

// Puhelimessakin omat piirrokset: emojimaiset kuvakkeet poistettu (käyttäjä 31.12.2026).
export const FLAT_CATEGORY_TILES = OWN_CATEGORY_TILES

export const ICON_CATEGORY_TILES = ICON_TILES.map(withHref)

// Puhelimen haun laatat (käyttäjän mallikuva 1.1.2027): enemmän ruokalajeja kuin
// etusivulla, kaikki samaa piirrettyä -icon-kuvasarjaa.
export const SEARCH_CATEGORY_TILES = [
  { label: 'Pizzat', icon: 'pizza', category: 'Kebab & Pizza' },
  { label: 'Burgerit', icon: 'burger', category: 'Burgerit' },
  { label: 'Sushit', icon: 'sushi', to: '/haku?q=sushi&rivi=Sushit' },
  { label: 'Kebab', icon: 'kebab', to: '/haku?q=kebab&rivi=Kebab' },
  { label: 'Siivet', icon: 'wings', to: '/haku?q=siivet&rivi=Siivet' },
  { label: 'Pastat', icon: 'pasta', category: 'Italialainen' },
  { label: 'Tacot', icon: 'tacos', category: 'Tacot' },
  { label: 'Kiinalainen', icon: 'chinese', category: 'Kiinalainen' },
  { label: 'Salaatit', icon: 'salad', category: 'Salaatit' },
  { label: 'Thai', icon: 'thai', category: 'Thai' },
  { label: 'Intialainen', icon: 'indian', category: 'Intialainen' },
  { label: 'Ramen', icon: 'ramen', category: 'Ramen' },
  { label: 'Kotiruoka', icon: 'chicken', category: 'Kotiruoka' },
  { label: 'Korealainen', icon: 'korean', category: 'Korealainen' },
  { label: 'Bowlit', icon: 'bowls', category: 'Bowlit' },
  { label: 'Vegaani', icon: 'vegan', category: 'Vegaani' },
  { label: 'Kahvilat', icon: 'dessert', category: 'Kahvila' },
  { label: 'Aamiainen', icon: 'breakfast', category: 'Aamiainen' },
].map((tile) => withHref({ ...tile, icon: `/category-${tile.icon}-icon.webp` }))
