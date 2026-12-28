import { DROPOFF_MIN, HANDOVER_MIN, hasCoords, rideMinutes, routeKm, travelMinutes } from '../../../frontend/src/lib/deliveryTime'

// Keikan kesto ja sopivuus. Raja on aika eikä matka, joten autolla ehtii hakea
// kauempaa kuin pyörällä. Nopeudet: deliveryTime.js (sama malli kuin asiakkaalla).
// ctx = { position, vehicle, now }.
//   MAX_APPROACH_MIN  näin kauan enintään ravintolaan: ei keikkoja toiselta puolelta kaupunkia
//   MAX_RIDE_MIN      näin kauan ruoka saa olla matkalla, jotta se pysyy lämpimänä
//   MAX_DELAY_MIN     toinen keikka saa myöhästyttää kumpaakaan asiakasta enintään näin paljon
//   MAX_EXTRA_MIN     toinen keikka saa pidentää matkaa enintään näin paljon, muuten se on eri suunnassa
export const MAX_APPROACH_MIN = 15
export const MAX_RIDE_MIN = 25
export const MAX_DELAY_MIN = 15
export const MAX_EXTRA_MIN = 8
// Ruoan valmistus alkaa vasta, kun hinnasta on sovittu (agree_delivery_price, 0058).
const MIN_PREP_MIN = 5

export const prepMinutes = (gig) => Math.max(MIN_PREP_MIN, Math.round(gig.prepMin))

// Minuutit ruoan valmistumiseen: sovitulla keikalla kellonajasta (readyAt).
const readyInMinutes = (gig, now) => (gig.readyAt ? Math.max(0, Math.ceil((gig.readyAt - now) / 60_000)) : prepMinutes(gig))

// Yksi keikka tästä hetkestä siihen, että ruoka on asiakkaalla:
// ajo ravintolaan, ruoan odotus, nouto, ajo asiakkaalle ja luovutus ovella.
export function planTrip(gig, { position, vehicle, now }) {
  const approachKm = routeKm(position, gig.restaurant)
  const approachMin = travelMinutes(approachKm, vehicle, 1)
  const waitMin = Math.max(0, readyInMinutes(gig, now) - approachMin)
  const rideMin = rideMinutes(gig.restaurant, gig.dropoff, vehicle)
  return {
    approachKm,
    approachMin,
    waitMin,
    // Asiakkaan sijainti voi puuttua: silloin matka on null ja aika keskiarvo.
    deliveryKm: hasCoords(gig.dropoff) ? routeKm(gig.restaurant, gig.dropoff) : null,
    rideMin,
    totalMin: approachMin + waitMin + HANDOVER_MIN + rideMin + DROPOFF_MIN,
  }
}

// Sama matka reitin oikeilla osuuksilla, jotka kartta sai reittihaulta: legs = [{ km, min }],
// nouto ja asiakas. legs on null, jos reittiä ei saatu: silloin matkaa ei kerrota ja
// aika on planTrip-arvio. Aika sisältää aina ruoan odotuksen ja luovutukset.
export function measuredTrip({ trip, ...gig }, legs, now) {
  const [approach, delivery] = legs ?? []
  if (!approach) return { km: null, totalMin: trip.totalMin }
  const waitMin = Math.max(0, readyInMinutes(gig, now) - approach.min)
  return {
    km: delivery ? approach.km + delivery.km : null,
    totalMin: approach.min + waitMin + HANDOVER_MIN + (delivery?.min ?? trip.rideMin) + DROPOFF_MIN,
  }
}

// Arvio kahtena lukuna, "13–17 min": 15 % kumpaankin suuntaan, vähintään 2 min.
export function minuteRange(minutes) {
  const spread = Math.max(2, minutes * 0.15)
  return `${Math.max(1, Math.round(minutes - spread))}–${Math.round(minutes + spread)} min`
}

const isReachable = (trip) => trip.approachMin <= MAX_APPROACH_MIN && trip.rideMin <= MAX_RIDE_MIN

// Uudet keikat kuljettajalle: vain järkevän ajan päässä olevat, nopein ensin.
export function suitableGigs(gigs, ctx) {
  return gigs
    .map((gig) => ({ gig, trip: planTrip(gig, ctx) }))
    .filter(({ trip }) => isReachable(trip))
    .sort((a, b) => a.trip.totalMin - b.trip.totalMin)
    .map(({ gig }) => gig)
}

// ---------------------------------------------------------------------------
// Pysähdykset
// ---------------------------------------------------------------------------

const REMAINING = { toCustomer: ['dropoff'], delivered: [] }

// Kaikki mahdolliset ajojärjestykset: [{ id, kind }]. Nouto on aina ennen toimitusta.
function allOrders(queues) {
  if (queues.every((queue) => !queue.length)) return [[]]
  return queues.flatMap((queue, index) =>
    queue.length ? allOrders(queues.map((item, i) => (i === index ? item.slice(1) : item))).map((rest) => [queue[0], ...rest]) : [],
  )
}

// Järjestyksestä ne pysähdykset, joita ei ole vielä tehty.
export const remainingOrder = (order, gigs) =>
  order.filter(({ id, kind }) => (REMAINING[gigs.find((gig) => gig.id === id)?.status] ?? ['pickup', 'dropoff']).includes(kind))

const ordersFor = (gigs) => allOrders(gigs.map((gig) => (REMAINING[gig.status] ?? ['pickup', 'dropoff']).map((kind) => ({ id: gig.id, kind }))))

// Matka annetussa järjestyksessä. Minuutit tästä hetkestä.
export function driveOrder(order, gigs, { position, vehicle, now }) {
  let from = position
  let minutes = 0
  const stops = order.map(({ id, kind }) => {
    const gig = gigs.find((item) => item.id === id)
    const pickup = kind === 'pickup'
    const point = pickup ? gig.restaurant : gig.dropoff
    const km = hasCoords(point) && hasCoords(from) ? routeKm(from, point) : null
    const there = pickup && gig.status === 'atRestaurant'
    const ride = km == null ? rideMinutes(from, point, vehicle) : travelMinutes(km, vehicle, 1)
    const arriveMin = minutes + (there ? 0 : ride)
    const waitMin = pickup ? Math.max(0, readyInMinutes(gig, now) - arriveMin) : 0
    minutes = arriveMin + waitMin + (pickup ? HANDOVER_MIN : DROPOFF_MIN)
    from = point
    return { id: `${id}-${kind}`, gig, kind, point, km, arriveMin, waitMin, doneMin: minutes }
  })
  return { order, stops, totalMin: minutes }
}

const fastest = (plans) => plans.reduce((best, plan) => (!best || plan.totalMin < best.totalMin ? plan : best), null)

function isFair(plan, gigs, ctx) {
  return gigs.every((gig) => {
    const find = (kind) => plan.stops.find((stop) => stop.gig === gig && stop.kind === kind)
    const dropoff = find('dropoff')
    if (!dropoff) return true
    const alone = fastest(ordersFor([gig]).map((order) => driveOrder(order, [gig], ctx))).totalMin
    return dropoff.arriveMin - (find('pickup')?.doneMin ?? 0) <= MAX_RIDE_MIN && dropoff.doneMin - alone <= MAX_DELAY_MIN
  })
}

// Sovittujen keikkojen ajojärjestys.
export function planDrive(gigs, ctx) {
  const plans = ordersFor(gigs).map((order) => driveOrder(order, gigs, ctx))
  return fastest(plans.filter((plan) => isFair(plan, gigs, ctx))) ?? fastest(plans)
}

// Sopiiko keikka jo valitun keikan matkalle? Ensimmäinen valinta määrää suunnan.
// { stops, totalMin, extraMin } tai null. extraMin = näin paljon matka pitenee.
export function planTogether(chosen, gig, ctx) {
  const gigs = [chosen, gig]
  if (gigs.some((item) => !hasCoords(item.dropoff))) return null
  const plans = ordersFor(gigs).map((order) => driveOrder(order, gigs, ctx))
  const shared = (plan) => plan.stops[1].kind === 'pickup'
  const best = fastest(plans.filter((plan) => shared(plan) && isFair(plan, gigs, ctx)))
  const separate = fastest(plans.filter((plan) => !shared(plan)))
  if (!best || best.totalMin >= separate.totalMin) return null
  const extraMin = Math.max(0, best.totalMin - planDrive([chosen], ctx).totalMin)
  return extraMin <= MAX_EXTRA_MIN ? { ...best, extraMin } : null
}
