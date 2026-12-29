import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { coordinate, hasCoords, routeKm } from '../../../frontend/src/lib/deliveryTime'
import { addDays, bankDay, daysBetween, startOfDay, startOfMonth } from './dates'
import { EXAMPLE_EARNINGS, exampleEarnings } from './exampleEarnings'
import { publicName } from './profile'
import { supabase } from './supabase'

// Maksut: kahden viikon jakso maanantaista sunnuntaihin, ja raha tulee tilille
// jakson jälkeisenä perjantaina (sama kuin vanhassa kuljettajasovelluksessa). Jos
// perjantai on pankkivapaa, raha tulee seuraavana pankkipäivänä.
const PERIOD_DAYS = 14
const FIRST_PERIOD = new Date(2026, 9, 19)
const PAY_DAY = PERIOD_DAYS + 4
// Näin monta jaksoa näytetään, nykyinen mukaan lukien.
const PERIODS = 6

export const sumCents = (gigs) => gigs.reduce((sum, gig) => sum + gig.cents, 0)

// Monesko jakso päivä on.
const periodIndex = (date) => Math.floor(daysBetween(FIRST_PERIOD, date) / PERIOD_DAYS)

const payDayOf = (start) => bankDay(addDays(start, PAY_DAY))

export const exampleGigs = () => exampleEarnings((day) => payDayOf(addDays(FIRST_PERIOD, periodIndex(day) * PERIOD_DAYS)))

// Viimeisimmät jaksot, uusin ensin: [{ start, end, payDay }].
function periods() {
  const current = periodIndex(new Date())
  return Array.from({ length: PERIODS }, (_, back) => {
    const start = addDays(FIRST_PERIOD, (current - back) * PERIOD_DAYS)
    return { start, end: addDays(start, PERIOD_DAYS - 1), payDay: payDayOf(start) }
  })
}

const FIELDS =
  'id, order_number, courier_assigned_at, delivered_at, picked_up_at, delivery_address, delivery_lat, delivery_lng, courier_fee_cents, courier_paid_at, restaurants(name, address, lat, lng), order_items(name, quantity), delivery_name, courier_reviews(id, stars, comment, created_at)'

// Katu ja talon numero riittävät: ei asuntoa enää toimituksen jälkeen.
const streetOf = (address) => address?.match(/^[^\d,]*\d*/)?.[0].trim() ?? ''

// Asiakkaan arvostelu tästä tilauksesta (0062, yksi per tilaus), null jos sitä ei ole.
function toReview(row) {
  const review = [row.courier_reviews ?? []].flat()[0]
  if (!review) return null
  return { id: review.id, name: publicName({ name: row.delivery_name?.trim() || 'Asiakas' }), stars: review.stars, comment: review.comment?.trim() ?? '', at: new Date(review.created_at) }
}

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
    items: row.order_items ?? [],
    review: toReview(row),
    // Milloin se maksettiin tilille (0064).
    paidAt: row.courier_paid_at ? new Date(row.courier_paid_at) : null,
  }
}

// Supabase antaa enintään näin monta riviä kerralla.
const PAGE = 1000

async function fetchGigs(courierId, from) {
  const gigs = []
  for (;;) {
    const { data, error } = await supabase
      .from('orders')
      .select(FIELDS)
      .eq('courier_id', courierId)
      .eq('courier_status', 'delivered')
      .gte('delivered_at', new Date(from).toISOString())
      .order('delivered_at', { ascending: false })
      .order('id')
      .range(gigs.length, gigs.length + PAGE - 1)
    if (error) return null
    gigs.push(...data.map(toGig))
    if (data.length < PAGE) return gigs
  }
}

// Haetut keikat: seuraava sivu aukeaa heti eikä tyhjänä. from: tästä alkaen
// kaikki keikat on haettu (aika millisekunteina).
let latest = { courierId: null, gigs: null, from: Infinity }
const cached = (courierId) => (latest.courierId === courierId ? latest : { courierId, gigs: null, from: Infinity })

// Toimitetut keikat, uusin ensin: { gigs: null | [], from, failed, reload }.
// Haetaan uudelleen aina, kun sivu avataan. since: hae vähintään tästä päivästä
// alkaen (koko vuosi), muuten viimeisimmät maksujaksot. Vanhemmat haetaan vain kerran.
export function useEarnings(courierId, since) {
  const [state, setState] = useState(() => {
    if (EXAMPLE_EARNINGS) return { gigs: exampleGigs(), from: 0, failed: false }
    const { gigs, from } = cached(courierId)
    return { gigs, from, failed: false }
  })
  const [attempt, setAttempt] = useState(0)
  const wanted = since ? +since : Infinity
  useFocusEffect(
    useCallback(() => {
      if (EXAMPLE_EARNINGS) return undefined
      let cancelled = false
      // Kuun alusta, jotta vanhinkin kuukausi on listassa kokonainen.
      const recent = +startOfMonth(periods().at(-1).start)
      const from = wanted < cached(courierId).from ? Math.min(wanted, recent) : recent
      fetchGigs(courierId, from).then((gigs) => {
        // Vanhat tiedot jäävät näkyviin, jos päivitys epäonnistuu.
        if (gigs) {
          const old = cached(courierId)
          latest = { courierId, gigs: [...gigs, ...(old.gigs ?? []).filter((gig) => gig.deliveredAt < from)], from: Math.min(from, old.from) }
        }
        if (!cancelled) setState((current) => (gigs ? { gigs: latest.gigs, from: latest.from, failed: false } : { ...current, failed: true }))
      })
      return () => {
        cancelled = true
      }
      // attempt: "Yritä uudelleen" hakee uudestaan.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courierId, wanted, attempt]),
  )
  const reload = () => {
    setState((current) => ({ ...current, failed: false }))
    setAttempt((n) => n + 1)
  }
  return { ...state, reload }
}

// Vuosi, jona kuljettaja ajoi ensimmäisen keikkansa, null kunnes se on haettu.
export function useFirstYear(courierId) {
  const [year, setYear] = useState(() => (EXAMPLE_EARNINGS ? exampleGigs().at(-1).deliveredAt.getFullYear() : null))
  useFocusEffect(
    useCallback(() => {
      if (EXAMPLE_EARNINGS) return undefined
      let cancelled = false
      supabase
        .from('orders')
        .select('delivered_at')
        .eq('courier_id', courierId)
        .eq('courier_status', 'delivered')
        .order('delivered_at')
        .limit(1)
        .then(({ data }) => !cancelled && data?.length && setYear(new Date(data[0].delivered_at).getFullYear()))
      return () => {
        cancelled = true
      }
    }, [courierId]),
  )
  return year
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

// Jakso on vielä kesken, joten summa kasvaa.
export const isGrowing = (payment) => payment.end >= startOfDay(new Date())

// Tulossa olevat maksut, seuraava ensin. Maanantaista maksupäivään niitä voi olla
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

// Päivät kuukausittain, uusin ensin: [{ month, days, count, cents }].
export function monthsOf(days) {
  const months = []
  for (const day of days) {
    const month = startOfMonth(day.day)
    if (+(months.at(-1)?.month ?? 0) !== +month) months.push({ month, days: [], count: 0, cents: 0 })
    const last = months.at(-1)
    last.days.push(day)
    last.count += day.gigs.length
    last.cents += day.cents
  }
  return months
}
