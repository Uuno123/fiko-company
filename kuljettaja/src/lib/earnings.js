import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { coordinate, hasCoords, routeKm } from '../../../frontend/src/lib/deliveryTime'
import { addDays, daysBetween, startOfDay } from './dates'
import { EXAMPLE_EARNINGS, exampleEarnings } from './exampleEarnings'
import { supabase } from './supabase'

// Maksut: kahden viikon jakso maanantaista sunnuntaihin, ja raha tulee tilille
// jakson jälkeisenä perjantaina (sama kuin vanhassa kuljettajasovelluksessa).
const PERIOD_DAYS = 14
const FIRST_PERIOD = new Date(2026, 9, 19)
const PAY_DAY = PERIOD_DAYS + 4
// Näin monta jaksoa näytetään, nykyinen mukaan lukien.
const PERIODS = 6

export const sumCents = (gigs) => gigs.reduce((sum, gig) => sum + gig.cents, 0)

// Monesko jakso päivä on.
const periodIndex = (date) => Math.floor(daysBetween(FIRST_PERIOD, date) / PERIOD_DAYS)

export const exampleGigs = () => exampleEarnings((day) => addDays(FIRST_PERIOD, periodIndex(day) * PERIOD_DAYS + PAY_DAY))

// Viimeisimmät jaksot, uusin ensin: [{ start, end, payDay }].
function periods() {
  const current = periodIndex(new Date())
  return Array.from({ length: PERIODS }, (_, back) => {
    const start = addDays(FIRST_PERIOD, (current - back) * PERIOD_DAYS)
    return { start, end: addDays(start, PERIOD_DAYS - 1), payDay: addDays(start, PAY_DAY) }
  })
}

const FIELDS =
  'id, order_number, courier_assigned_at, delivered_at, picked_up_at, delivery_address, delivery_lat, delivery_lng, courier_fee_cents, courier_paid_at, restaurants(name, address, lat, lng)'

// Katu ja talon numero riittävät: ei asuntoa enää toimituksen jälkeen.
const streetOf = (address) => address?.match(/^[^\d,]*\d*/)?.[0].trim() ?? ''

function toGig(row) {
  const from = { lat: coordinate(row.restaurants?.lat), lng: coordinate(row.restaurants?.lng) }
  const to = { lat: coordinate(row.delivery_lat), lng: coordinate(row.delivery_lng) }
  return {
    id: row.id,
    // Ilman alkuosaa: "0064".
    number: row.order_number?.replace(/^\D+/, '') ?? '',
    restaurant: row.restaurants?.name ?? 'Ravintola',
    restaurantStreet: streetOf(row.restaurants?.address),
    street: streetOf(row.delivery_address),
    agreedAt: row.courier_assigned_at ? new Date(row.courier_assigned_at) : null,
    pickedUpAt: row.picked_up_at ? new Date(row.picked_up_at) : null,
    deliveredAt: new Date(row.delivered_at),
    // Reitti kartalle, jos molemmat paikat tiedetään.
    points: hasCoords(from) && hasCoords(to) ? { from, to } : null,
    km: hasCoords(from) && hasCoords(to) ? routeKm(from, to) : null,
    // Koko sovittu kuljetushinta on kuljettajan (courier_fee_cents, 0058).
    cents: row.courier_fee_cents ?? 0,
    // Milloin se maksettiin tilille (0064).
    paidAt: row.courier_paid_at ? new Date(row.courier_paid_at) : null,
  }
}

// Viimeksi haetut keikat: seuraava sivu aukeaa heti eikä tyhjänä.
let latest = { courierId: null, gigs: null }

// Toimitetut keikat, uusin ensin: { gigs: null | [], failed, reload }.
// Haetaan uudelleen aina, kun sivu avataan.
export function useEarnings(courierId) {
  const [state, setState] = useState(() => ({ gigs: EXAMPLE_EARNINGS ? exampleGigs() : latest.courierId === courierId ? latest.gigs : null, failed: false }))
  const [attempt, setAttempt] = useState(0)
  useFocusEffect(
    useCallback(() => {
      if (EXAMPLE_EARNINGS) return undefined
      let cancelled = false
      supabase
        .from('orders')
        .select(FIELDS)
        .eq('courier_id', courierId)
        .eq('courier_status', 'delivered')
        .gte('delivered_at', periods().at(-1).start.toISOString())
        .order('delivered_at', { ascending: false })
        .then(({ data, error }) => {
          if (cancelled) return
          // Vanhat tiedot jäävät näkyviin, jos päivitys epäonnistuu.
          if (error) {
            setState((current) => ({ ...current, failed: true }))
            return
          }
          latest = { courierId, gigs: data.map(toGig) }
          setState({ gigs: latest.gigs, failed: false })
        })
      return () => {
        cancelled = true
      }
      // attempt: "Yritä uudelleen" hakee uudestaan.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courierId, attempt]),
  )
  const reload = () => {
    setState((current) => ({ ...current, failed: false }))
    setAttempt((n) => n + 1)
  }
  return { ...state, reload }
}

// Maksut uusin ensin: [{ start, end, payDay, gigs, cents, status }].
//   coming   maksupäivä on tulossa
//   waiting  maksupäivä meni, mutta rahaa ei ole vielä merkitty maksetuksi
//   paid     maksettu; payDay on silloin oikea maksupäivä
// Nykyinen jakso on aina mukana, muut vain jos niillä on keikkoja.
export function paymentsFrom(gigs) {
  const today = startOfDay(new Date())
  return periods()
    .map((period) => {
      const own = gigs.filter((gig) => gig.deliveredAt >= period.start && gig.deliveredAt < addDays(period.end, 1))
      const paid = own.length > 0 && own.every((gig) => gig.paidAt)
      return {
        ...period,
        gigs: own,
        cents: sumCents(own),
        payDay: paid ? startOfDay(Math.max(...own.map((gig) => gig.paidAt))) : period.payDay,
        status: paid ? 'paid' : period.payDay >= today ? 'coming' : 'waiting',
      }
    })
    .filter((payment, index) => !index || payment.gigs.length)
}

// Tulossa olevat maksut, seuraava ensin. Maanantaista perjantaihin niitä voi olla
// kaksi: päättynyt jakso ja juuri alkanut. Tyhjä jakso vain, jos muita ei ole.
export function comingPayments(payments) {
  const coming = payments.filter((payment) => payment.status === 'coming').reverse()
  const withGigs = coming.filter((payment) => payment.gigs.length)
  return withGigs.length ? withGigs : coming
}

// Keikat päivittäin, uusin ensin: [{ day, gigs, cents }]. gigs on jo uusin ensin.
export function daysOf(gigs) {
  const days = []
  for (const gig of gigs) {
    const day = startOfDay(gig.deliveredAt)
    if (+(days.at(-1)?.day ?? 0) !== +day) days.push({ day, gigs: [], cents: 0 })
    days.at(-1).gigs.push(gig)
    days.at(-1).cents += gig.cents
  }
  return days
}
