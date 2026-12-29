import { demoOptionGroups } from './demoOptions.js'

// TILAPÄINEN, esittelyä varten: tilattavissa oleva "feikki" McDonald's. Sitä ei ole
// tietokannassa - getRestaurantById (lib/api.js) palauttaa sen täältä, joten
// ravintolasivu, kori ja kassa toimivat sille kuten oikealle ravintolalle. Kassa
// tekee tilauksista aina simuloidun DEMO-tilauksen (Cart.jsx simulateQuickPay),
// ei oikeaa maksua eikä tilausriviä. Etusivun ja kategoriasivun McDonald's-
// täytekortti osoittaa tänne (lib/categories.js, demoId).
//
// Ravintola on myös tietokannassa samalla id:llä (migraatio 0043), joten
// suosikit ja tilaukset tallentuvat sille kuten oikealle ravintolalle.

// Sama sisältö kuin supabase/migrations/0038_add_burger_talli_mcdonalds_items.sql.
export const MCDONALDS_DEMO_MENU = [
  {
    id: '093e4d5c-ed7a-470e-94a9-a60d0582aa6e',
    name: 'Maple BBQ & Bacon Double Quarter Pounder®',
    description:
      'Seesaminsiemensämpylä, kaksi isoa 100 % naudanlihapihviä, kaksi cheddarsulatejuustosiivua, pekonia, Maple BBQ -kastiketta ja sipulia.',
    price_cents: 1265,
    category: 'Burgerit',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca81f3ee-affb-11f1-984a-fe269514dbf4_fi3180.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: '7855b43a-a6ff-46d3-8b76-a893596ff4ba',
    name: 'Maple BBQ & Bacon Double Quarter Pounder® -ateria',
    description:
      'Seesaminsiemensämpylä, kaksi isoa 100 % naudanlihapihviä, kaksi cheddarsulatejuustosiivua, pekonia, Maple BBQ -kastiketta ja sipulia. Ateriaan kuuluu ranskalaiset ja juoma.',
    price_cents: 1900,
    category: 'Ateriat',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca830c16-affb-11f1-984a-fe269514dbf4_fi3181.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: 'fe0d6b72-9b01-4f62-b3c0-da29e8bcf3f9',
    name: 'Maple BBQ & Bacon Quarter Pounder®',
    description:
      'Seesaminsiemensämpylä, iso 100 % naudanlihapihvi, kaksi cheddarsulatejuustosiivua, pekonia, Maple BBQ -kastiketta ja sipulia.',
    price_cents: 995,
    category: 'Burgerit',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca842538-affb-11f1-984a-fe269514dbf4_fi3177.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: '92c062c0-3b1e-4247-874b-a4c4315a0d1b',
    name: 'Maple BBQ & Bacon Quarter Pounder® -ateria',
    description:
      'Seesaminsiemensämpylä, iso 100 % naudanlihapihvi, kaksi cheddarsulatejuustosiivua, pekonia, Maple BBQ -kastiketta ja sipulia. Ateriaan kuuluu ranskalaiset ja juoma.',
    price_cents: 1495,
    category: 'Ateriat',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca855516-affb-11f1-984a-fe269514dbf4_fi3178.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: 'deeb5773-8aeb-43b9-bf92-a35b964a0887',
    name: 'Big Arch®',
    description:
      'Big Arch -sämpylä, kaksi 100 % naudanlihapihviä, vaaleaa cheddarsulatejuustoa, salaattia, sipulia ja Big Arch -kastiketta.',
    price_cents: 1380,
    category: 'Burgerit',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca871676-affb-11f1-984a-fe269514dbf4_fi3183.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: '33caa326-c30b-4436-a5c0-4e1715acd15d',
    name: 'Big Arch® -ateria',
    description:
      'Big Arch -sämpylä, kaksi 100 % naudanlihapihviä, vaaleaa cheddarsulatejuustoa, salaattia, sipulia ja Big Arch -kastiketta. Ateriaan kuuluu ranskalaiset ja juoma.',
    price_cents: 1915,
    category: 'Ateriat',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/ca8931a4-affb-11f1-984a-fe269514dbf4_fi3184.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: '3bbf839a-4d73-4753-8ddf-1825edbee865',
    name: 'Double Big Tasty® Bacon',
    description:
      'Seesaminsiemensämpylä, kaksi 100 % naudanlihapihviä, vaaleaa cheddarsulatejuustoa, tomaattia, salaattia ja pekonia.',
    price_cents: 1380,
    category: 'Burgerit',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/4c33cf9c-63c2-11f1-8c5c-724a2a819d31_fi6069.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: '35155c6f-72f3-4ed0-9a33-47aa2ce9b528',
    name: 'Double Big Tasty® Bacon -ateria',
    description:
      'Seesaminsiemensämpylä, kaksi 100 % naudanlihapihviä, vaaleaa cheddarsulatejuustoa, tomaattia, salaattia ja pekonia. Ateriaan kuuluu ranskalaiset ja juoma.',
    price_cents: 1915,
    category: 'Ateriat',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/4c4aadb6-63c2-11f1-aa97-724a2a819d31_fi2800.png?w=960',
    is_available: true,
    tags: [],
  },
  {
    id: 'c59181de-b136-44dd-b92c-f819069e4122',
    name: 'Double Quarter Pounder® with Cheese',
    description:
      'Seesaminsiemensämpylä, kaksi isoa 100 % naudanlihapihviä, cheddarsulatejuustoa, tuoretta sipulia, suolakurkkua ja ketsuppia.',
    price_cents: 1120,
    category: 'Burgerit',
    image_url:
      'https://imageproxy.wolt.com/menu/menu-images/5adee2ab5a5917000f1f1140/4c5436d8-63c2-11f1-aa97-724a2a819d31_fi8011.png?w=960',
    is_available: true,
    tags: [],
  },
]

// Sama id kuin tietokannassa (migraatio 0043): tilaukset ovat oikeita
// orders-rivejä, jotka ravintolan dashboard, kuljettaja-app ja asiakkaan
// seuranta näkevät. Vain maksu on vielä simuloitu.
export const DEMO_MCDONALDS_ID = 'b42ac227-e8eb-4086-8de4-f2d7043465fd'

const DEMO_RESTAURANTS = {
  [DEMO_MCDONALDS_ID]: {
    id: DEMO_MCDONALDS_ID,
    // Ravintolan nimi sijainnin kanssa (käyttäjän pyyntö 3.11.2026).
    name: "McDonald's Kuopio Tehdaskatu",
    category: 'Burgerit',
    image_url: 'https://tb-static.uber.com/prod/image-proc/processed_images/80b8b1fc8fc45837929d905c5fd2666c/5e48b5818af0117f322d7c4ae77977a8.jpeg',
    description: 'Esittelyravintola - tilaukset ovat oikeita, maksu on simuloitu.',
    // Kuvitteellinen osoite Kuopion keskustassa, jotta etäisyys, reittikartta
    // ja tilauksen seuranta toimivat.
    address: 'Tehdaskatu, Kuopio',
    city: 'Kuopio',
    lat: 62.8922,
    lng: 27.6795,
    is_open: true,
    // 9,8 / 10 (käyttäjän pyyntö 28.10.2026; 1–5-asteikolla 4.9).
    rating: 4.9,
    pickup_estimate_minutes: 15,
    free_delivery: false,
    menu_items: MCDONALDS_DEMO_MENU.map((item) => ({ ...item, menu_item_option_groups: demoOptionGroups(item) })),
    isDemo: true,
  },
}

export function getDemoRestaurant(id) {
  return DEMO_RESTAURANTS[id] ?? null
}
