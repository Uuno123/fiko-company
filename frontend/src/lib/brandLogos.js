import { TRIAL_LOOK } from './trialLook.js'

// Ravintolaketjujen logot (käyttäjän pyyntö 29.10.2026, vain designia varten):
// ketjujen omilta sivuilta haetut logot public/logos-kansiossa (McDonald'sin
// kaaret Wikimedia Commonsista, koska yhtiön sivut estävät haun). Ennen oikeaa
// käyttöä ravintoloilta tarvitaan lupa logojen käyttöön.
// pad: lisätila korkealle merkille, jottei se täytä ympyrää reunasta reunaan.
// bg: taustaväri valkoiselle logolle (Taco Bell). search: hakusana, jos eri kuin nimi.
// tile: etusivun "Suositut brändit" -laatan taustaväri (3.11.2026), oletus valkoinen.
export const BRAND_LOGOS = [
  { name: "McDonald's", logo: '/logos/mcdonalds.svg', pad: 20, tile: '#264a33' },
  { name: 'Hesburger', logo: '/logos/hesburger.svg' },
  { name: 'Burger King', logo: '/logos/burger-king.png', tile: '#f5ebdc' },
  { name: 'Kotipizza', logo: '/logos/kotipizza.svg', pad: 16 },
  { name: 'KFC', logo: '/logos/kfc.png', pad: 12 },
  { name: 'Subway', logo: '/logos/subway.png' },
  { name: 'Five Guys', logo: '/logos/five-guys.svg', pad: 16 },
  { name: 'Taco Bell', logo: '/logos/taco-bell.svg', pad: 12, bg: '#702082', tile: '#702082' },
  { name: 'Friends & Brgrs', search: 'Friends & Burgers', logo: '/logos/friends-burgers.svg' },
  { name: 'Rolls', logo: '/logos/rolls.png', pad: 12 },
  { name: 'Starbucks', logo: '/logos/starbucks.svg', pad: 14 },
  { name: 'Pancho Villa', logo: '/logos/pancho-villa.png' },
]

const normalize = (value) => (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Ketjun logo ravintolan nimen perusteella ("McDonald's Kuopio" -> McDonald's),
// esim. ravintolasivun pyöreään logoon. null, jos ketjua ei tunneta.
export function brandLogoFor(restaurantName) {
  const name = normalize(restaurantName)
  if (!name) return null
  return (
    BRAND_LOGOS.find((brand) => {
      const keys = [brand.name, brand.search].filter(Boolean).map(normalize)
      return keys.some((key) => name.startsWith(key))
    }) ?? null
  )
}

// Kuopion ravintoloiden logot etusivun kortteihin (käyttäjä 1.1.2027), haettu
// ravintoloiden omilta sivuilta (Luckiefun's: Redin sivu, Chitir: ketjun sivu).
// Valmiiksi rajattuja neliöitä, tausta mukana. Logoihin EI ole lupaa: TRIAL_LOOK
// poistaa ne kokeilukuvien mukana ennen oikeaa avausta.
const KUOPIO_LOGOS = [
  ['Arnolds', 'arnolds'],
  ["Barot's", 'barots'],
  ['Blocco', 'blocco'],
  ['Café Trube', 'cafe-trube'],
  ['Chitir Chicken', 'chitir-chicken'],
  ['Dragon Sheng', 'dragon-sheng'],
  ['Espresso House', 'espresso-house'],
  ['Fjorno', 'fjorno'],
  ['Lounaskahvila Hilima', 'hilima'],
  ['Kahvila Houkutus', 'houkutus'],
  ['Lentävä Kalakukko', 'lentava-kalakukko'],
  ["Luckiefun's", 'luckiefuns'],
  ['Mandala', 'mandala'],
  ['Namaste', 'namaste'],
  ['Ozaki', 'ozaki'],
  ['Sanskriti', 'sanskriti'],
  ['Seoul Good', 'seoul-good'],
  ['Pizzeria Sorrento', 'sorrento'],
  ['Sweetown', 'sweetown'],
]

// Kortin logo: { src, bg, full } tai null. full = kuva täyttää koko neliön.
export function cardLogoFor(restaurantName) {
  const brand = brandLogoFor(restaurantName)
  if (brand) return { src: brand.logo, bg: brand.bg, full: false }
  const name = normalize(restaurantName)
  const own = TRIAL_LOOK && name ? KUOPIO_LOGOS.find(([key]) => name.startsWith(normalize(key))) : null
  return own ? { src: `/logos/kuopio/${own[1]}.webp`, full: true } : null
}

// Ravintolan itse lataama logo ensin, sitten tunnettu logo, muuten null.
export const restaurantLogo = (restaurant) =>
  restaurant.logo_url ? { src: restaurant.logo_url, full: true } : cardLogoFor(restaurant.name)

// Pienet ravintolakuvat (haun ehdotukset, ostoskori, suosikit, tilaukset):
// ketjun logo kuvan sijaan (käyttäjän pyyntö 30.10.2026). Ravintolakorteissa
// ja ravintolasivun kuvassa käytetään edelleen ruokakuvaa.
// Palauttaa { src, logo: true, style } tai kuvan { src, logo: false } tai null.
export function restaurantThumb(name, imageUrl) {
  const brand = brandLogoFor(name)
  if (brand) {
    return {
      src: brand.logo,
      logo: true,
      style: brand.bg ? { background: brand.bg } : undefined,
    }
  }
  return imageUrl ? { src: imageUrl, logo: false } : null
}
