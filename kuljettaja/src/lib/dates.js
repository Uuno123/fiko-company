const LONG = ['Sunnuntai', 'Maanantai', 'Tiistai', 'Keskiviikko', 'Torstai', 'Perjantai', 'Lauantai']
const MONTHS = ['Tammikuu', 'Helmikuu', 'Maaliskuu', 'Huhtikuu', 'Toukokuu', 'Kesäkuu', 'Heinäkuu', 'Elokuu', 'Syyskuu', 'Lokakuu', 'Marraskuu', 'Joulukuu']

export const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)
export const monthName = (date) => MONTHS[date.getMonth()]
// "Joulukuu", muilta vuosilta "Joulukuu 2025".
export const monthTitle = (date) => (date.getFullYear() === new Date().getFullYear() ? monthName(date) : `${monthName(date)} ${date.getFullYear()}`)

// "Perjantai 1.1."
export const longDate = (date) => `${LONG[date.getDay()]} ${shortDate(date)}`
// "perjantaina 1.1."
export const onDate = (date) => `${LONG[date.getDay()].toLowerCase()}na ${shortDate(date)}`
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

// Pääsiäissunnuntai (gregoriaaninen laskukaava).
function easter(year) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1)
}

// Tilisiirrot eivät kulje viikonloppuna eivätkä eurooppalaisina pankkivapaina:
// uudenvuodenpäivä, pitkäperjantai, 2. pääsiäispäivä, vappu, joulupäivä ja tapaninpäivä.
function isBankDay(date) {
  if ([0, 6].includes(date.getDay())) return false
  if (['1.1.', '1.5.', '25.12.', '26.12.'].includes(shortDate(date))) return false
  return ![-2, 1].includes(daysBetween(easter(date.getFullYear()), date))
}

// Sama päivä tai seuraava pankkipäivä.
export function bankDay(date) {
  let day = date
  while (!isBankDay(day)) day = addDays(day, 1)
  return day
}

// Kokonaisia päiviä. Pyöristys: kesäajan vaihtuessa päivä on 23 tai 25 tuntia.
export const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / 86_400_000)

// "Tänään", "Eilen" tai "Maanantai 6.10."
export const dayName = (date) => recentDay(date) ?? longDate(date)

function recentDay(date) {
  const ago = daysBetween(date, new Date())
  if (ago === 0) return 'Tänään'
  return ago === 1 ? 'Eilen' : null
}

// "24 min" tai "1 h 5 min". Vähintään minuutti. Lasketaan näkyvistä kellonajoista,
// jotta osat ja koko kesto täsmäävät.
export function duration(from, to) {
  const total = Math.max(1, Math.floor(to / 60_000) - Math.floor(from / 60_000))
  const hours = Math.floor(total / 60)
  return [hours && `${hours} h`, (total % 60 || !hours) && `${total % 60} min`].filter(Boolean).join(' ')
}

// "21.–27.12." tai kuun vaihtuessa "28.12.–3.1."
export function dateRange(from, to) {
  return `${from.getMonth() === to.getMonth() ? `${from.getDate()}.` : shortDate(from)}–${shortDate(to)}`
}
