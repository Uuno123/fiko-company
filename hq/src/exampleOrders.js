import { ORDERED_TODAY as CUSTOMERS } from './customers.js'

// Keksittyjä tilauksia, kunnes HQ hakee oikeat tietokannasta. Nimet ja numerot
// eivät ole oikeiden ihmisten.
export const SERVICE_CENTS = 99

export const RESTAURANTS = [
  { id: 'itsudemo', name: 'Itsudemo', address: 'Petkelkuja 2, Kuopio', phone: '017 555 0120', menu: [['Lohipoke', 1390], ['Gyoza, 6 kpl', 690], ['Misokeitto', 350]] },
  { id: 'kickin', name: 'Kickin Korean', address: 'Neulamäentie 12, Kuopio', phone: '017 555 0134', menu: [['Korean Fried Chicken', 1490], ['Kimchi-ranskalaiset', 590], ['Limonadi', 300]] },
  { id: 'talli', name: 'Burger Talli', address: 'Puijonkatu 15, Kuopio', phone: '017 555 0151', menu: [['Pekoniburgeri', 1290], ['Bataattiranskalaiset', 550], ['Pirtelö', 490]] },
]
const COURIERS = [
  { id: 'sanna', name: 'Sanna Koivisto', vehicle: 'Auto', phone: '040 555 0142' },
  { id: 'mikko', name: 'Mikko Savolainen', vehicle: 'Sähköpyörä', phone: '040 555 0167' },
  { id: 'elias', name: 'Elias Heikkinen', vehicle: 'Polkupyörä', phone: '040 555 0118' },
]

const clock = (minutes) => `${Math.floor(minutes / 60)}.${String(minutes % 60).padStart(2, '0')}`

// steps: [vaihe, kellonaika], aika on null, jos vaihe ei ole vielä tapahtunut.
const RUNNING = [
  {
    id: '0148',
    state: 'late',
    lateMinutes: 14,
    restaurant: RESTAURANTS[0],
    customer: CUSTOMERS[0],
    courier: COURIERS[0],
    items: RESTAURANTS[0].menu,
    deliveryCents: 450,
    time: 'Tilattu 17.58',
    steps: [['Tilattu ja maksettu', '17.58'], ['Hinta sovittu kuskin kanssa', '18.01'], ['Ravintola hyväksyi', '18.02'], ['Kuski haki ruoan', '18.21'], ['Perillä, arvio 18.38', null]],
  },
  {
    id: '0149',
    state: 'preparing',
    restaurant: RESTAURANTS[1],
    customer: CUSTOMERS[1],
    courier: COURIERS[1],
    items: RESTAURANTS[1].menu,
    deliveryCents: 390,
    time: 'Tilattu 18.31',
    steps: [['Tilattu ja maksettu', '18.31'], ['Hinta sovittu kuskin kanssa', '18.34'], ['Ravintola hyväksyi', '18.35'], ['Ruoka valmis, arvio 18.55', null], ['Perillä, arvio 19.12', null]],
  },
  {
    id: '0150',
    state: 'searching',
    restaurant: RESTAURANTS[2],
    customer: CUSTOMERS[2],
    courier: null,
    items: RESTAURANTS[2].menu.slice(0, 2),
    deliveryCents: null,
    time: 'Tilattu 18.46',
    steps: [['Tilattu ja maksettu', '18.46'], ['Hinta sovitaan kuskin kanssa', null], ['Ravintola hyväksyy', null], ['Kuski hakee ruoan', null], ['Perillä', null]],
  },
]

// Tämän päivän aiemmat: 16 toimitettua ja yksi peruttu, uusin ensin.
const EARLIER = Array.from({ length: 17 }, (_, n) => {
  const ordered = 11 * 60 + 5 + n * 24
  const restaurant = RESTAURANTS[n % 3]
  const base = { id: String(131 + n).padStart(4, '0'), restaurant, customer: CUSTOMERS[n % CUSTOMERS.length], items: restaurant.menu.slice(0, 1 + (n % 3)) }
  if (n === 8)
    return {
      ...base,
      state: 'cancelled',
      courier: null,
      deliveryCents: null,
      time: `Peruttu ${clock(ordered + 10)}`,
      steps: [['Tilattu ja maksettu', clock(ordered)], ['Peruttu, kuskia ei löytynyt', clock(ordered + 10)], ['Rahat palautettu asiakkaalle', clock(ordered + 10)]],
    }
  const arrived = ordered + 33 + (n % 9)
  return {
    ...base,
    state: 'delivered',
    courier: COURIERS[n % 3],
    deliveryCents: 320 + (n % 5) * 50,
    time: `Toimitettu ${clock(arrived)}`,
    steps: [['Tilattu ja maksettu', clock(ordered)], ['Hinta sovittu kuskin kanssa', clock(ordered + 2)], ['Ravintola hyväksyi', clock(ordered + 3)], ['Kuski haki ruoan', clock(ordered + 20 + (n % 6))], ['Perillä', clock(arrived)]],
  }
}).reverse()

export const EXAMPLE_ORDERS = [...RUNNING, ...EARLIER]
