import { TRIAL_LOOK } from './trialLook.js'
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

// KOKEILU (käyttäjä 31.12.2026): DoorDashin kuvakkeet (näkyvyys lib/trialLook.js)
// puhelimen kategorioissa. Vain ne, joille on uusi kuva: Kebab ja Sushit
// puuttuvat, kunnes käyttäjä antaa niille kuvat.
const trialIcon = (file) =>
  `https://img.cdn4dd.com/p/fit=contain,width=200,height=200,format=auto,quality=75/managed/dineout/cuisine-icons-v2/${file}.png`
const own = (label) => TILES.find((tile) => tile.label === label)
const trialTiles = () => [
  { ...own('Pizzat'), icon: trialIcon('pizza') },
  { ...own('Burgerit'), icon: trialIcon('burgers') },
  { label: 'Aasia', icon: trialIcon('asian'), category: 'Aasialainen' },
  { label: 'Kana', icon: trialIcon('chicken'), category: 'siivet' },
  { ...own('Pastat'), label: 'Italialainen', icon: trialIcon('italian') },
  { label: 'Meksikolainen', icon: trialIcon('mexican'), category: 'meksiko' },
  { label: 'Leivät', icon: trialIcon('sandwiches'), category: 'leivät' },
  { label: 'Salaatit', icon: trialIcon('salad'), category: 'Salaatit' },
]

export const FLAT_CATEGORY_TILES = TRIAL_LOOK ? trialTiles().map(withHref) : OWN_CATEGORY_TILES
