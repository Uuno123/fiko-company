const SHORT = ['Su', 'Ma', 'Ti', 'Ke', 'To', 'Pe', 'La']
const LONG = ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai']

// "Perjantai 1.1."
export const longDate = (date) => `${LONG[date.getDay()]} ${shortDate(date)}`
export const shortDate = (date) => `${date.getDate()}.${date.getMonth() + 1}.`

export function startOfDay(date) {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return day
}

export function addDays(date, days) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

// Kokonaisia päiviä. Pyöristys: kesäajan vaihtuessa päivä on 23 tai 25 tuntia.
export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86_400_000)

// "Tänään", "Eilen" tai "Maanantai 6.10."
export const dayName = (date) => recentDay(date) ?? longDate(date)
// Sama lyhyesti: "Ma 6.10."
export const shortDayName = (date) => recentDay(date) ?? `${SHORT[date.getDay()]} ${shortDate(date)}`

function recentDay(date) {
  const ago = daysBetween(date, new Date())
  if (ago === 0) return 'Tänään'
  if (ago === 1) return 'Eilen'
  return null
}

// "21.–27.12." tai kuun vaihtuessa "28.12.–3.1."
export function dateRange(from, to) {
  return `${from.getMonth() === to.getMonth() ? `${from.getDate()}.` : shortDate(from)}–${shortDate(to)}`
}
