import { addDays, longDate, monthName, monthTitle, startOfDay, startOfMonth } from './dates'
import { sumCents } from './earnings'

const WEEKDAYS = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su']
const MONTHS_SHOWN = 3
// Kuukauden pylväistä nimetään vain joka seitsemäs päivä.
const LABEL_EVERY = 7
const MINUTE = 60_000

const addMonths = (date, months) => new Date(date.getFullYear(), date.getMonth() + months, 1)
const weekStart = (date) => addDays(startOfDay(date), -((date.getDay() + 6) % 7))

// Ajat, joista tilastot voi katsoa: [{ key, title, start, end, bars }]. bars: pylväiden
// { start, end, label, name }, eli viikon ja kuukauden päivät tai vuoden kuukaudet.
export function statPeriods(now = new Date()) {
  const day = (start, label) => ({ start, end: addDays(start, 1), label, name: longDate(start).toLowerCase() })
  const week = (key, title, start) => ({ key, title, start, end: addDays(start, 7), unit: 'päivä', bars: WEEKDAYS.map((label, i) => day(addDays(start, i), label)) })
  const month = (back) => {
    const start = addMonths(startOfMonth(now), -back)
    const end = addMonths(start, 1)
    const count = new Date(end.getFullYear(), end.getMonth(), 0).getDate()
    return { key: `kuu ${back}`, title: monthTitle(start), start, end, unit: 'päivä', bars: Array.from({ length: count }, (_, i) => day(addDays(start, i), i % LABEL_EVERY ? '' : `${i + 1}.`)) }
  }
  const year = new Date(now.getFullYear(), 0, 1)
  const months = Array.from({ length: 12 }, (_, i) => {
    const start = addMonths(year, i)
    return { start, end: addMonths(year, i + 1), label: monthName(start)[0], name: monthName(start).toLowerCase() }
  })
  return [
    week('viikko 0', 'Tämä viikko', weekStart(now)),
    week('viikko 1', 'Viime viikko', addDays(weekStart(now), -7)),
    ...Array.from({ length: MONTHS_SHOWN }, (_, back) => month(back)),
    { key: 'vuosi', title: `Vuosi ${now.getFullYear()}`, start: year, end: addMonths(year, 12), unit: 'kuukausi', bars: months },
  ]
}

const within = (gigs, { start, end }) => gigs.filter((gig) => gig.deliveredAt >= start && gig.deliveredAt < end)
const average = (values) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null)

// Kahden tunnin jakso, jolla toimituksia on ollut eniten: "klo 18–20".
function busiest(gigs) {
  const hours = Array(24).fill(0)
  for (const gig of gigs) hours[gig.deliveredAt.getHours()] += 1
  const pairs = hours.map((count, hour) => count + hours[(hour + 1) % 24])
  const hour = pairs.indexOf(Math.max(...pairs))
  return `klo ${hour}–${(hour + 2) % 24}`
}

// Jakson luvut. Tieto, jota ei ole yhdestäkään keikasta, on null.
export function statsOf(all, period) {
  const gigs = within(all, period)
  if (!gigs.length) return null
  const cents = sumCents(gigs)
  const bars = period.bars.map((bar) => {
    const own = within(gigs, bar)
    return { ...bar, count: own.length, cents: sumCents(own) }
  })
  const known = gigs.filter((gig) => gig.km != null)
  return {
    cents,
    count: gigs.length,
    bars,
    best: bars.reduce((best, bar, i) => (bar.cents > bars[best].cents ? i : best), 0),
    averageCents: Math.round(cents / gigs.length),
    km: known.length ? known.reduce((sum, gig) => sum + gig.km, 0) : null,
    minutes: average(gigs.filter((gig) => gig.agreedAt).map((gig) => (gig.deliveredAt - gig.agreedAt) / MINUTE)),
    busiest: busiest(gigs),
  }
}
