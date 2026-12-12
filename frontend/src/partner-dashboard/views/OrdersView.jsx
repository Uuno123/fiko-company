import { useState } from 'react'
import { Bike, Inbox, ShoppingBag } from 'lucide-react'
import { nextOrderStatus, orderStatusLabel } from '../../lib/orderStatus.js'
import { useDashboard } from '../context.js'
import { useNow } from '../hooks.js'
import OrderDetail, { CourierStatus, DueLabel, PendingCountdown, restaurantActionLabel } from '../OrderDetail.jsx'
import { EmptyState } from '../ui.jsx'
import { itemCount, orderPlacedAt } from '../utils.js'

// Tilaukset koko näytön leveydellä (käyttäjän pyyntö 12.12.2026, "tee paras"):
// kolme saraketta vierekkäin - Uudet, Keittiössä, Valmiina - kuten
// ravintoloiden keittiönäytöissä. Kortissa tuotteet ja seuraava toiminto;
// napautus avaa tilauksen tiedot sivulta liukuvaan ikkunaan. Puhelimella
// sarakkeet allekkain.
const COLUMNS = [
  { key: 'new', title: 'Uudet', statuses: ['pending'] },
  { key: 'kitchen', title: 'Keittiössä', statuses: ['confirmed', 'preparing'] },
  { key: 'ready', title: 'Valmiina', statuses: ['ready'] },
]

function minutesSince(value, now) {
  return Math.max(Math.floor((now - new Date(value).getTime()) / 60_000), 0)
}

function OrderCard({ order, onOpen, onAdvance, busy }) {
  const now = useNow(30_000)
  const isDelivery = order.delivery_method === 'delivery'
  const pending = order.status === 'pending'
  const actionLabel = pending ? 'Hyväksy' : restaurantActionLabel(order)
  const lines = order.order_items ?? []
  const shown = lines.slice(0, 4)
  const more = lines.length - shown.length

  return (
    <article className={`pd-ocard pd-ocard--${order.status}`}>
      <button type="button" className="pd-ocard__body" onClick={onOpen}>
        <span className="pd-ocard__top">
          <strong>{order.order_number}</strong>
          <span className="pd-ocard__name">{order.delivery_name?.split(' ')[0] || 'Asiakas'}</span>
          <span className="pd-ocard__time">
            {pending ? <PendingCountdown createdAt={orderPlacedAt(order)} compact /> : <DueLabel order={order} />}
          </span>
        </span>
        <span className="pd-ocard__meta">
          {isDelivery ? <Bike size={13} aria-hidden="true" /> : <ShoppingBag size={13} aria-hidden="true" />}
          {isDelivery ? 'Kuljetus' : 'Nouto'} · {itemCount(order)} tuotetta
          {pending && ` · ${minutesSince(orderPlacedAt(order), now)} min sitten`}
        </span>
        <ul className="pd-ocard__lines">
          {shown.map((line) => (
            <li key={line.id}>
              <span>{line.quantity}×</span> {line.name}
            </li>
          ))}
          {more > 0 && <li className="pd-ocard__more">+ {more} muuta</li>}
        </ul>
        {order.delivery_notes && <span className="pd-ocard__note">{order.delivery_notes}</span>}
        {isDelivery && !pending && (
          <span className="pd-ocard__courier">
            <CourierStatus order={order} />
          </span>
        )}
      </button>
      {actionLabel && (
        <button
          type="button"
          className={`pd-btn ${pending ? 'pd-btn--accent' : 'pd-btn--secondary'} pd-ocard__action`}
          disabled={busy}
          // Hyväksyntä vaatii valmistusajan: avataan tiedot.
          onClick={pending ? onOpen : onAdvance}
        >
          {actionLabel}
        </button>
      )}
    </article>
  )
}

export default function OrdersView() {
  const { ordersState, toast } = useDashboard()
  const { orders, status, updateOrder } = ordersState
  const [selectedId, setSelectedId] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const selected = orders.find((o) => o.id === selectedId) ?? null
  const columns = COLUMNS.map((column) => ({
    ...column,
    list: orders
      .filter((o) => column.statuses.includes(o.status))
      .sort((a, b) => new Date(orderPlacedAt(a)) - new Date(orderPlacedAt(b))),
  }))

  async function advance(order) {
    const next = nextOrderStatus(order.status)
    setBusyId(order.id)
    const error = await updateOrder(order.id, { status: next })
    setBusyId(null)
    toast(error ? 'Päivitys epäonnistui. Yritä uudelleen.' : orderStatusLabel(next, order.delivery_method), error ? 'error' : 'default')
  }

  return (
    <div className="pd-view pd-view--orders pd-view--board3">
      {status === 'error' && (
        <EmptyState icon={Inbox} title="Tilauksia ei voitu hakea" text="Tarkista yhteys - lista päivittyy automaattisesti kun yhteys palaa." />
      )}

      {status !== 'error' && (
        <div className="pd-board3">
          {columns.map((column) => (
            <section key={column.key} className={`pd-board3__col pd-board3__col--${column.key}`}>
              <h2 className="pd-board3__head">
                {column.title}
                <span>{column.list.length}</span>
              </h2>
              <div className="pd-board3__list">
                {status === 'loading' && <div className="pd-skeleton pd-skeleton--ticket" />}
                {status === 'ready' && column.list.length === 0 && <p className="pd-board3__empty">Ei tilauksia</p>}
                {column.list.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    busy={busyId === order.id}
                    onOpen={() => setSelectedId(order.id)}
                    onAdvance={() => advance(order)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {selected && <OrderDetail order={selected} onClose={() => setSelectedId(null)} />}
    </div>
  )
}
