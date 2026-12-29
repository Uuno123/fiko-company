// Tilauksen tiedot tekstiksi ja luvuiksi: samat etusivulla, listassa ja tilauksen sivulla.
export const isRunning = (order) => order.state !== 'delivered' && order.state !== 'cancelled'

export const foodCents = (order) => order.items.reduce((sum, [, cents]) => sum + cents, 0)

export function orderText(order) {
  if (order.state === 'cancelled') return 'Kuskia ei löytynyt'
  if (!order.courier) return `Asiakas ${order.customer.name}`
  if (order.state === 'late') return `${order.lateMinutes} min myöhässä, kuski ${order.courier.name}`
  return `Kuski ${order.courier.name}`
}

export const euro = (cents) => `${(cents / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

export const number = (value) => value.toLocaleString('fi-FI')

// Tasaeurot isoihin lukuihin.
export const euros = (cents) => `${number(Math.round(cents / 100))} €`

// Päivän luvut. Peruttuja ei lasketa, ja myynti on ruoat ilman kuljetusta.
export function dayOf(orders) {
  const list = orders.filter((order) => order.state !== 'cancelled')
  return { count: list.length, running: list.filter(isRunning).length, food: list.reduce((sum, order) => sum + foodCents(order), 0) }
}

// Yhteinen arvosana: enemmän arvosteluja saanut painaa enemmän.
export function average(list) {
  const reviews = list.reduce((sum, item) => sum + item.reviews, 0)
  return { reviews, rating: reviews ? list.reduce((sum, item) => sum + (item.rating ?? 0) * item.reviews, 0) / reviews : null }
}

// Keskimääräinen aika tilauksesta perille, minuutteina.
export function deliveryMinutes(orders) {
  const minutes = (clock) => clock.split('.').reduce((hours, mins) => hours * 60 + Number(mins), 0)
  const times = orders.filter((order) => order.state === 'delivered').map(({ steps }) => minutes(steps.at(-1)[1]) - minutes(steps[0][1]))
  return times.length ? Math.round(times.reduce((sum, time) => sum + time, 0) / times.length) : null
}
