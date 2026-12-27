import { haversineKm } from '../../../frontend/src/lib/deliveryTime'
import { suitableGigs } from './trip'

// ESIMERKKIKEIKAT, kunnes oikeat kytketään (courier_bid_requests, 0058).
// from = ravintola ja to = asiakas kuljettajan sijainnista. Ensimmäinen ja
// kolmas menevät samaan suuntaan. haggles: asiakas ehdottaa ensin omaa hintaansa.
const EXAMPLES = [
  {
    from: [0.004, 0.007],
    to: [-0.003, 0.012],
    area: '70100 Kuopio',
    prepMin: 12,
    haggles: true,
    items: [
      [2, 'Kanaburger-ateria'],
      [1, 'Juustohampurilainen'],
      [1, 'Bataattiranskalaiset'],
      [2, 'Coca-Cola 0,5 l'],
    ],
  },
  {
    from: [-0.005, 0.009],
    to: [-0.006, -0.016],
    area: '70200 Kuopio',
    prepMin: 8,
    haggles: true,
    items: [
      [2, 'Pepperonipizza'],
      [1, 'Kana-pekonipizza'],
      [1, 'Valkosipulileipä'],
      [3, 'Coca-Cola 0,5 l'],
    ],
  },
  {
    from: [0.002, -0.009],
    to: [-0.004, 0.007],
    area: '70110 Kuopio',
    prepMin: 10,
    haggles: false,
    items: [
      [2, 'Pad thai kanalla'],
      [2, 'Kevätrullat'],
      [1, 'Mangolassi'],
    ],
  },
  // Toisella puolella Kuopiota: algoritmi jättää tämän pois.
  { from: [-0.09, -0.06], to: [-0.08, -0.05], area: '70820 Kuopio', prepMin: 15, haggles: true, items: [[1, 'Lounas']] },
]
const START_CENTS = 450
const ON_THE_WAY_CENTS = 350

const move = (point, [lat, lng]) => ({ lat: point.lat + lat, lng: point.lng + lng })

function exampleGig(example, index, restaurant, dropoff) {
  return {
    id: `${Date.now()}-${index}`,
    orderNumber: 1042 + index,
    restaurant,
    // Tarkka osoite näytetään vasta, kun hinnasta on sovittu.
    dropoff: { ...dropoff, area: example.area, address: `Esimerkkikatu ${12 + index} B 14`, customer: 'Maija Virtanen', phone: '+358400000000', notes: 'Ovikoodi 1234, 3. kerros' },
    items: example.items.map(([quantity, name]) => ({ quantity, name })),
    prepMin: example.prepMin,
    haggles: example.haggles,
    status: 'new',
    bidCents: START_CENTS,
    customerCents: null,
    bidAt: null,
    answerAt: null,
    readyAt: null,
  }
}

export function exampleGigs(restaurants, ctx, count) {
  const nearest = restaurants
    .map((item) => ({ ...item, km: haversineKm(ctx.position, item) }))
    .filter((item) => item.km <= 2)
    .sort((a, b) => a.km - b.km)
  const gigs = EXAMPLES.map((example, index) => {
    const real = index < 3 ? nearest[index] : null
    const restaurant = real
      ? { name: real.name, address: real.address?.split(',')[0] ?? '', lat: real.lat, lng: real.lng }
      : { name: `Esimerkkiravintola ${index + 1}`, address: `Kauppakatu ${index + 1}`, ...move(ctx.position, example.from) }
    return exampleGig(example, index, restaurant, move(ctx.position, example.to))
  })
  return suitableGigs(gigs, ctx).slice(0, count)
}

// Uusi keikka, joka tulee kesken matkan ja sopii sille.
export function exampleOnTheWay(chosen) {
  const example = { ...EXAMPLES[2], area: chosen.dropoff.area }
  const restaurant = { name: 'Esimerkkiravintola 5', address: 'Kauppakatu 5', ...move(chosen.restaurant, [0.001, 0.002]) }
  return { ...exampleGig(example, 5, restaurant, move(chosen.dropoff, [0.001, -0.002])), bidCents: ON_THE_WAY_CENTS }
}
