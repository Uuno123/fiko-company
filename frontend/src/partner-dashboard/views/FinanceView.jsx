import { useMemo, useState } from 'react'
import { useDashboard } from '../context.js'
import { Segmented } from '../ui.jsx'
import { formatDate, formatPrice, restaurantShareCents, sumSales } from '../utils.js'

const PERIODS = [
  { value: 'this', label: 'Tämä kuukausi' },
  { value: 'last', label: 'Edellinen kuukausi' },
]

function monthRange(which) {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth() - (which === 'last' ? 1 : 0), 1)
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1)
  return { start, end }
}

// Talous pelkistetty 12.12.2026: paketteja / kuukausimaksua ei enää ole Bidropissa,
// joten tilitys = myynti (subtotal - alennus, utils.restaurantShareCents).
// Yritystiedot löytyvät asetuksista.
export default function FinanceView() {
  const { ordersState } = useDashboard()
  const { orders } = ordersState
  const [period, setPeriod] = useState('this')

  const month = useMemo(() => {
    const { start, end } = monthRange(period)
    const list = orders.filter((o) => {
      const t = new Date(o.created_at)
      return t >= start && t < end && o.status !== 'cancelled'
    })
    const sales = sumSales(list)
    const deliveries = list.filter((o) => o.delivery_method === 'delivery').length
    return { list, sales, deliveries, start }
  }, [orders, period])

  const monthName = month.start.toLocaleDateString('fi-FI', { month: 'long' })

  return (
    <div className="pd-view pd-rep pd-fin">
      <div className="pd-rep__tools">
        <Segmented value={period} onChange={setPeriod} options={PERIODS} label="Kausi" />
      </div>

      <section className="pd-hist__summary pd-rep__summary">
        <div className="pd-hist__sales">
          <span>Tilitettävä · {monthName}</span>
          <strong>{formatPrice(month.sales)}</strong>
        </div>
        <div className="pd-hist__facts">
          <span>
            <b>{month.list.length}</b> tilausta
          </span>
          <span>
            kuljetus <b>{month.deliveries}</b>
          </span>
          <span>
            nouto <b>{month.list.length - month.deliveries}</b>
          </span>
        </div>
      </section>

      <section className="pd-rep__section">
        <h2>Tilaukset</h2>
        {month.list.length === 0 ? (
          <p className="pd-rep__empty">Ei tilauksia tällä kaudella.</p>
        ) : (
          <div className="pd-table-wrap pd-hist__table">
            <table className="pd-table">
              <thead>
                <tr>
                  <th>Tilaus</th>
                  <th>Päivä</th>
                  <th>Tapa</th>
                  <th className="pd-num">Sinulle</th>
                </tr>
              </thead>
              <tbody>
                {month.list.map((o) => (
                  <tr key={o.id}>
                    <td className="pd-strong">{o.order_number}</td>
                    <td>{formatDate(o.created_at)}</td>
                    <td>{o.delivery_method === 'delivery' ? 'Kuljetus' : 'Nouto'}</td>
                    <td className="pd-num pd-strong">{formatPrice(restaurantShareCents(o))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="pd-fin__note">
        Ruokasummat tilitetään tilillesi kahden viikon välein.
      </p>
    </div>
  )
}
