import { useMemo, useState } from 'react'
import { useDashboard } from '../context.js'
import { BarChart, Segmented } from '../ui.jsx'
import { DAY_MS, daysAgo, formatPrice, inRange, lineTotalCents, percentChange, sumSales } from '../utils.js'

const PERIODS = [
  { value: 7, label: '7 päivää' },
  { value: 30, label: '30 päivää' },
  { value: 90, label: '90 päivää' },
]

const HEAT_DAYS = ['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su']
const HEAT_HOURS = Array.from({ length: 14 }, (_, i) => i + 10)

function periodOrders(orders, days, offset = 0) {
  const to = new Date(daysAgo(offset - 1).getTime())
  const from = daysAgo(days - 1 + offset)
  return orders.filter((o) => inRange(o, from, to))
}

export default function StatsView() {
  const { ordersState } = useDashboard()
  const { orders } = ordersState
  const [days, setDays] = useState(30)

  const stats = useMemo(() => {
    const current = periodOrders(orders, days)
    const previous = periodOrders(orders, days, days)
    const valid = current.filter((o) => o.status !== 'cancelled')
    const prevValid = previous.filter((o) => o.status !== 'cancelled')
    const sales = sumSales(valid)
    const prevSales = sumSales(prevValid)
    const avg = valid.length ? Math.round(sales / valid.length) : 0
    const prevAvg = prevValid.length ? Math.round(prevSales / prevValid.length) : 0
    const cancelRate = current.length ? Math.round(((current.length - valid.length) / current.length) * 100) : 0
    const prevCancelRate = previous.length ? Math.round(((previous.length - prevValid.length) / previous.length) * 100) : 0

    // Päivittäin 7/30 pv, viikoittain 90 pv (13 pylvästä on luettavampi kuin 90).
    const bucketDays = days === 90 ? 7 : 1
    const bucketCount = Math.ceil(days / bucketDays)
    const start = daysAgo(days - 1)
    const chart = Array.from({ length: bucketCount }, (_, i) => {
      const from = new Date(start.getTime() + i * bucketDays * DAY_MS)
      const to = new Date(from.getTime() + bucketDays * DAY_MS)
      const label =
        bucketDays === 7
          ? `vk ${i + 1}`
          : days === 7
            ? from.toLocaleDateString('fi-FI', { weekday: 'short' })
            : // 30 pv: joka viides päivä ja tämä päivä, muuten akseli on pelkkää numerosotkua.
              (bucketCount - 1 - i) % 5 === 0
              ? `${from.getDate()}.${from.getMonth() + 1}`
              : ''
      return { key: i, label, value: sumSales(valid.filter((o) => inRange(o, from, to))), highlight: i === bucketCount - 1 }
    })

    const products = new Map()
    for (const order of valid) {
      for (const line of order.order_items ?? []) {
        const entry = products.get(line.name) ?? { name: line.name, qty: 0, sales: 0 }
        entry.qty += line.quantity
        entry.sales += lineTotalCents(line)
        products.set(line.name, entry)
      }
    }
    const topProducts = [...products.values()].sort((a, b) => b.qty - a.qty).slice(0, 8)

    const heat = HEAT_DAYS.map(() => HEAT_HOURS.map(() => 0))
    for (const order of valid) {
      const t = new Date(order.created_at)
      const day = (t.getDay() + 6) % 7
      const hourIndex = HEAT_HOURS.indexOf(t.getHours())
      if (hourIndex >= 0) heat[day][hourIndex] += 1
    }
    const heatMax = Math.max(1, ...heat.flat())

    const delivery = valid.filter((o) => o.delivery_method === 'delivery').length
    const customers = new Map()
    for (const order of valid) {
      if (order.customer_id) customers.set(order.customer_id, (customers.get(order.customer_id) ?? 0) + 1)
    }
    const returning = [...customers.values()].filter((n) => n > 1).length

    const promised = valid.filter((o) => o.estimated_ready_at)
    const avgPromised = promised.length
      ? Math.round(
          promised.reduce((s, o) => s + (new Date(o.estimated_ready_at) - new Date(o.created_at)) / 60_000, 0) / promised.length,
        )
      : null

    return {
      current,
      valid,
      sales,
      prevSales,
      avg,
      prevAvg,
      cancelRate,
      prevCancelRate,
      prevCount: prevValid.length,
      chart,
      topProducts,
      heat,
      heatMax,
      delivery,
      customers: customers.size,
      returning,
      avgPromised,
    }
  }, [orders, days])

  const maxQty = Math.max(1, ...stats.topProducts.map((p) => p.qty))
  const deliveryShare = stats.valid.length ? Math.round((stats.delivery / stats.valid.length) * 100) : 0

  const periodLabel = PERIODS.find((p) => p.value === days)?.label.replace('päivää', 'pv')
  const hasSales = stats.valid.length > 0
  const returningShare = stats.customers ? Math.round((stats.returning / stats.customers) * 100) : 0

  // Raportit pelkistettynä 12.12.2026: yksi yhteenvetokortti kuten historiassa,
  // osiot ilman laatikoita, ei värillisiä nuolia.
  return (
    <div className="pd-view pd-rep">
      <div className="pd-rep__tools">
        <Segmented value={days} onChange={setDays} options={PERIODS} label="Aikaväli" />
      </div>

      <section className="pd-hist__summary pd-rep__summary">
        <div className="pd-hist__sales">
          <span>Myynti · {periodLabel}</span>
          <strong>{formatPrice(stats.sales)}</strong>
          <Change value={percentChange(stats.sales, stats.prevSales)} />
        </div>
        <div className="pd-hist__facts">
          <span>
            <b>{stats.valid.length}</b> tilausta
          </span>
          <span>
            keskiostos <b>{formatPrice(stats.avg)}</b>
          </span>
          {stats.cancelRate > 0 && (
            <span>
              hylätty tai peruttu <b>{stats.cancelRate} %</b>
            </span>
          )}
        </div>
      </section>

      <section className="pd-rep__section">
        <h2>Myynti {days === 90 ? 'viikoittain' : 'päivittäin'}</h2>
        {hasSales ? (
          <BarChart data={stats.chart} formatValue={formatPrice} height={200} />
        ) : (
          <p className="pd-rep__empty">Ei myyntiä valitulla aikavälillä.</p>
        )}
      </section>

      <div className="pd-rep__cols">
        <section className="pd-rep__section">
          <h2>Myydyimmät tuotteet</h2>
          {!hasSales && <p className="pd-rep__empty">Ei vielä myytyjä tuotteita.</p>}
          <ol className="pd-top">
            {stats.topProducts.map((p, i) => (
              <li key={p.name}>
                <span className="pd-top__rank">{i + 1}</span>
                <span className="pd-top__name">
                  <strong>{p.name}</strong>
                  <span className="pd-top__bar">
                    <span style={{ width: `${(p.qty / maxQty) * 100}%` }} />
                  </span>
                </span>
                <span className="pd-top__qty">{p.qty} kpl</span>
                <span className="pd-top__sales">{formatPrice(p.sales)}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="pd-rep__section">
          <h2>Kiireisimmät ajat</h2>
          <div className="pd-heat" role="img" aria-label="Tilausmäärät viikonpäivittäin ja tunneittain">
            <span />
            {HEAT_HOURS.map((h) => (
              <span key={h} className="pd-heat__hour">
                {h % 2 === 0 ? h : ''}
              </span>
            ))}
            {HEAT_DAYS.map((day, d) => (
              <HeatRow key={day} day={day} values={stats.heat[d]} max={stats.heatMax} />
            ))}
          </div>
        </section>
      </div>

      <section className="pd-rep__section">
        <h2>Asiakkaat</h2>
        <div className="pd-hist__facts pd-rep__facts">
          <span>
            kotiinkuljetus <b>{deliveryShare} %</b>
          </span>
          <span>
            nouto <b>{100 - deliveryShare} %</b>
          </span>
          <span>
            <b>{stats.customers}</b> asiakasta
          </span>
          <span>
            palaavia <b>{returningShare} %</b>
          </span>
          {stats.avgPromised != null && (
            <span>
              luvattu valmistusaika <b>{stats.avgPromised} min</b>
            </span>
          )}
        </div>
      </section>
    </div>
  )
}

// Muutos edelliseen jaksoon pienellä harmaalla tekstillä, ilman nuolia.
function Change({ value }) {
  if (value == null || value === 0) return null
  return (
    <em className="pd-rep__change">
      {value > 0 ? '+' : '−'}
      {Math.abs(value)} % edelliseen jaksoon
    </em>
  )
}

function HeatRow({ day, values, max }) {
  return (
    <>
      <span className="pd-heat__day">{day}</span>
      {values.map((value, i) => (
        <span
          key={i}
          className="pd-heat__cell"
          title={`${day} klo ${HEAT_HOURS[i]}: ${value} tilausta`}
          style={{ '--heat': value === 0 ? 0 : 0.15 + (value / max) * 0.85 }}
        />
      ))}
    </>
  )
}
