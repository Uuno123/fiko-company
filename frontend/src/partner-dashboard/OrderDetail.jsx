import { useEffect, useState } from 'react'
import { Ban, Bike, KeyRound, MapPin, MessageSquareText, Phone, Printer, ShoppingBag, Timer } from 'lucide-react'
import {
  courierPickupAt,
  isOrderCancellable,
  nextOrderActionLabel,
  nextOrderStatus,
  orderStatusLabel,
} from '../lib/orderStatus.js'
import { useDashboardApi } from './api.js'
import { useDashboard } from './context.js'
import { useNow } from './hooks.js'
import { Badge, Drawer, ErrorNote, Modal } from './ui.jsx'
import {
  PENDING_AUTO_CANCEL_MINUTES,
  formatDateTime,
  formatPrice,
  formatTime,
  lineTotalCents,
  minutesUntil,
  orderPlacedAt,
  restaurantShareCents,
} from './utils.js'
import { printOrderTicket } from './print.js'
import { RESTAURANT_MIDWAY_REASONS, RESTAURANT_REJECT_REASONS } from '../lib/cancelReasons.js'

export const STATUS_TONE = {
  pending: 'accent',
  confirmed: 'info',
  preparing: 'info',
  ready: 'success',
  completed: 'neutral',
  cancelled: 'danger',
}

const READY_OPTIONS = [5, 10, 15, 20, 25, 30, 40, 45, 60]
const DELAY_OPTIONS = [5, 10, 15]

// Hylkäyksen syy tallentuu tilaukselle koodina (orders.cancel_reason, 0057), ja
// asiakas näkee sen selkokielellä (lib/cancelReasons.js: verkkosivu, sovellus,
// seuranta). Hyväksytyn tilauksen voi perua kesken valmistuksen omilla syillä
// (käyttäjän pyyntö 18.11.2026); maksu palautuu backendin settlement.js:ssä.
const REJECT_REASONS = RESTAURANT_REJECT_REASONS

export function PendingCountdown({ createdAt, compact = false }) {
  const now = useNow(1000)
  const remainingMs = new Date(createdAt).getTime() + PENDING_AUTO_CANCEL_MINUTES * 60_000 - now
  if (remainingMs <= 0) return <span className="pd-countdown is-expired">{compact ? 'Peruuntuu' : 'Peruuntuu hetkenä minä hyvänsä'}</span>
  const seconds = Math.floor(remainingMs / 1000)
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  return (
    <span className={`pd-countdown${seconds < 30 ? ' is-urgent' : ''}`}>
      <Timer size={14} aria-hidden="true" />
      {compact ? text : `Hyväksy ${text} kuluessa, muuten tilaus peruuntuu`}
    </span>
  )
}

export function DueLabel({ order }) {
  const now = useNow(30_000)
  if (!order.estimated_ready_at) return null
  const minutes = minutesUntil(order.estimated_ready_at, now)
  const late = minutes < 0
  return (
    <span className={`pd-due${late ? ' is-late' : minutes <= 5 ? ' is-soon' : ''}`}>
      {late ? `Myöhässä ${Math.abs(minutes)} min` : `Valmis klo ${formatTime(order.estimated_ready_at)} · ${minutes} min`}
    </span>
  )
}

// Kuljettajan tila toimitustilauksessa (kuljettaja-app, migraatio 0043). Saapumisaika
// ei ole ennen valmistumisaikaa, vaikka valmistusaikaa lisättäisiin keikan jälkeen.
export function CourierStatus({ order }) {
  if (order.delivery_method !== 'delivery') return null
  // Järjestelmä perui: kahdella hakukierroksella kukaan kuljettaja ei ottanut keikkaa (0046).
  if (order.status === 'cancelled') {
    return order.cancel_reason === 'no_courier' ? (
      <Badge tone="danger">
        <Bike size={13} aria-hidden="true" />
        Ei kuljettajaa - peruttu
      </Badge>
    ) : null
  }
  switch (order.courier_status) {
    case 'assigned': {
      const pickupAt = courierPickupAt(order)
      return (
        <Badge tone="info">
          <Bike size={13} aria-hidden="true" />
          {pickupAt ? `Kuljettaja saapuu klo ${formatTime(pickupAt)}` : 'Kuljettaja tulossa'}
        </Badge>
      )
    }
    case 'at_restaurant':
      return (
        <Badge tone="accent">
          <Bike size={13} aria-hidden="true" />
          Kuljettaja paikalla
        </Badge>
      )
    case 'picked_up':
      return (
        <Badge tone="success">
          <Bike size={13} aria-hidden="true" />
          Kuljettaja noutanut
        </Badge>
      )
    case 'delivered':
      return (
        <Badge tone="neutral">
          <Bike size={13} aria-hidden="true" />
          {order.delivered_at ? `Toimitettu klo ${formatTime(order.delivered_at)}` : 'Toimitettu'}
        </Badge>
      )
    default:
      if (!['confirmed', 'preparing', 'ready'].includes(order.status)) return null
      // Kuljettaja luopui keikasta (migraatio 0045): tilaus on taas muiden tarjolla.
      return order.courier_released_at ? (
        <Badge tone="warning">
          <Bike size={13} aria-hidden="true" />
          Kuljettaja luopui - etsitään uutta
        </Badge>
      ) : (
        <Badge tone="neutral">
          <Bike size={13} aria-hidden="true" />
          {dispatchLabel(order)}
        </Badge>
      )
  }
}

// Kuljettajahaku (migraatio 0046): alkaa noin 15 min ennen valmistumista, sitten
// kierrokset lähimmästä kuljettajasta alkaen.
function dispatchLabel(order) {
  const startsAt = order.dispatch_next_at ? new Date(order.dispatch_next_at) : null
  if (!order.dispatch_round && startsAt && startsAt.getTime() > Date.now()) {
    return `Kuljettajaa haetaan klo ${formatTime(startsAt)}`
  }
  if (order.dispatch_round > 1) return `Etsitään kuljettajaa (kierros ${order.dispatch_round})`
  return 'Etsitään kuljettajaa'
}

// Ravintolan seuraava toiminto. Toimitustilauksessa kuljettaja kuittaa noudon
// itse noutokoodilla - ravintola voi silti merkitä tilauksen luovutetuksi.
export function restaurantActionLabel(order) {
  if (order.delivery_method === 'delivery' && order.status === 'ready') {
    if (order.courier_status === 'picked_up') return null
    if (order.courier_status === 'assigned' || order.courier_status === 'at_restaurant') return 'Luovutettu kuljettajalle'
  }
  return nextOrderActionLabel(order.status)
}

// Noutokoodi kuljettajalle - todiste siitä, että tilaus luovutettiin oikealle kuljettajalle.
function PickupCode({ order }) {
  const api = useDashboardApi()
  const [code, setCode] = useState(null)
  const needed =
    order.delivery_method === 'delivery' && (order.courier_status === 'assigned' || order.courier_status === 'at_restaurant')

  useEffect(() => {
    if (!needed) return undefined
    let cancelled = false
    api
      .fetchPickupCode(order.id)
      .then((value) => !cancelled && setCode(typeof value === 'string' ? value : null))
      .catch((err) => console.error('Noutokoodin haku epäonnistui', err))
    return () => {
      cancelled = true
    }
  }, [api, needed, order.id])

  if (!needed || !code) return null
  return (
    <div className="pd-detail-block pd-pickup-code">
      <h3>
        <KeyRound size={16} aria-hidden="true" /> Noutokoodi kuljettajalle
      </h3>
      <strong className="pd-pickup-code__value">{code}</strong>
      <p className="pd-muted">
        Anna koodi kuljettajalle, kun luovutat tilauksen - hän kuittaa noudon sillä. Voit myös merkitä tilauksen
        luovutetuksi.
      </p>
    </div>
  )
}

// midway: tilaus on jo hyväksytty - perutaan kesken valmistuksen omilla syillä.
function RejectModal({ order, onConfirm, onClose, busy, midway = false }) {
  const reasons = midway ? RESTAURANT_MIDWAY_REASONS : REJECT_REASONS
  const [reason, setReason] = useState(reasons[0])
  return (
    <Modal
      title={`${midway ? 'Peru' : 'Hylkää'} tilaus ${order.order_number}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="pd-btn pd-btn--ghost" onClick={onClose} disabled={busy}>
            Takaisin
          </button>
          <button type="button" className="pd-btn pd-btn--danger" onClick={() => onConfirm(reason)} disabled={busy}>
            {busy ? (midway ? 'Perutaan...' : 'Hylätään...') : midway ? 'Peru tilaus' : 'Hylkää tilaus'}
          </button>
        </>
      }
    >
      <p className="pd-muted">
        {midway
          ? 'Asiakas näkee syyn tilauksensa seurannassa, ja maksu palautetaan hänelle. Valitse syy:'
          : 'Asiakkaalle ilmoitetaan, ettei tilausta voida toimittaa. Valitse syy:'}
      </p>
      <div className="pd-radio-list">
        {reasons.map((option) => (
          <label key={option.key} className={`pd-radio${reason.key === option.key ? ' is-checked' : ''}`}>
            <input type="radio" name="reject-reason" checked={reason.key === option.key} onChange={() => setReason(option)} />
            {option.label}
          </label>
        ))}
      </div>
    </Modal>
  )
}

// inline: tabletin tilausnäkymän oikea paneeli (12.12.2026) - sama sisältö
// ilman sivulta liukuvaa ikkunaa. Toiminnon jälkeen onClose valitsee seuraavan.
export default function OrderDetail({ order, onClose, inline = false }) {
  const { ordersState, restaurant, storeStatus, toast } = useDashboard()
  const api = useDashboardApi()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [readyMinutes, setReadyMinutes] = useState(() => {
    const base = order.delivery_method === 'delivery' ? 20 : 15
    return base + (storeStatus.busy?.extra ?? 0)
  })
  const [showReject, setShowReject] = useState(false)
  const [soldOut, setSoldOut] = useState([])

  const isDelivery = order.delivery_method === 'delivery'
  const actionLabel = restaurantActionLabel(order)
  const active = ['confirmed', 'preparing', 'ready'].includes(order.status)

  async function update(fields, successMessage) {
    setBusy(true)
    setError('')
    const err = await ordersState.updateOrder(order.id, fields)
    setBusy(false)
    if (err) {
      setError('Päivitys epäonnistui. Tarkista yhteys ja yritä uudelleen.')
      return false
    }
    if (successMessage) toast(successMessage)
    return true
  }

  // Hyväksynnän, hylkäyksen ja vaiheen vaihdon jälkeen palataan taululle -
  // keittiössä seuraava tilaus on tärkeämpi kuin juuri käsitellyn tiedot.
  async function accept() {
    const estimated = new Date(Date.now() + readyMinutes * 60_000).toISOString()
    const ok = await update({ status: 'confirmed', estimated_ready_at: estimated }, `Tilaus hyväksytty - valmis ${readyMinutes} min kuluttua`)
    if (ok) onClose()
  }

  async function advance() {
    const next = nextOrderStatus(order.status)
    const ok = await update({ status: next }, orderStatusLabel(next, order.delivery_method))
    if (ok) onClose()
  }

  async function addTime(minutes) {
    const base = order.estimated_ready_at ? new Date(order.estimated_ready_at).getTime() : Date.now()
    const next = new Date(Math.max(base, Date.now()) + minutes * 60_000).toISOString()
    await update({ estimated_ready_at: next }, `Valmistusaikaa lisätty ${minutes} min`)
  }

  async function reject(reason) {
    setBusy(true)
    setError('')
    // Syy tallentuu, kun migraatio 0057 on ajettu - ilman sitä hylkäys
    // tallennetaan silti, vain ilman syytä.
    let err = await ordersState.updateOrder(order.id, { status: 'cancelled', cancel_reason: reason.key })
    if (err) err = await ordersState.updateOrder(order.id, { status: 'cancelled' })
    setBusy(false)
    if (err) {
      setError('Päivitys epäonnistui. Tarkista yhteys ja yritä uudelleen.')
      setShowReject(false)
      return
    }
    toast(`Tilaus ${order.status === 'pending' ? 'hylätty' : 'peruttu'}: ${reason.label.toLowerCase()}`)
    setShowReject(false)
    onClose()
  }

  async function markSoldOut(line) {
    if (!line.menu_item_id) return
    try {
      await api.updateMenuItem(line.menu_item_id, { is_available: false })
      setSoldOut((prev) => [...prev, line.menu_item_id])
      toast(`${line.name} merkitty loppuneeksi ruokalistalta`)
    } catch (err) {
      console.error('Tuotteen merkitseminen loppuneeksi epäonnistui', err)
      toast('Tuotteen päivitys epäonnistui', 'error')
    }
  }

  const footer = (
    <div className="pd-order-actions">
      {order.status === 'pending' && (
        <>
          <button type="button" className="pd-btn pd-btn--ghost" disabled={busy} onClick={() => setShowReject(true)}>
            Hylkää
          </button>
          <button type="button" className="pd-btn pd-btn--primary pd-btn--grow" disabled={busy} onClick={accept}>
            {busy ? 'Hyväksytään...' : `Hyväksy · valmis ${readyMinutes} min`}
          </button>
        </>
      )}
      {/* Hyväksytyn tilauksen peruutus kesken valmistuksen (18.11.2026). */}
      {active && (
        <button type="button" className="pd-btn pd-btn--ghost" disabled={busy} onClick={() => setShowReject(true)}>
          Peru
        </button>
      )}
      {active && actionLabel && (
        <button
          type="button"
          className="pd-btn pd-btn--primary pd-btn--grow"
          disabled={busy}
          onClick={advance}
        >
          {actionLabel}
        </button>
      )}
    </div>
  )

  const body = (
    <>
      <div className="pd-order-detail">
        <div className="pd-order-detail__status">
          <Badge tone={STATUS_TONE[order.status]}>{orderStatusLabel(order.status, order.delivery_method)}</Badge>
          <Badge tone="neutral">
            {isDelivery ? <Bike size={13} aria-hidden="true" /> : <ShoppingBag size={13} aria-hidden="true" />}
            {isDelivery ? 'Kotiinkuljetus' : 'Nouto'}
          </Badge>
          {order.status === 'pending' && <PendingCountdown createdAt={orderPlacedAt(order)} />}
          {active && <DueLabel order={order} />}
          <CourierStatus order={order} />
        </div>

        <PickupCode order={order} />

        {order.status === 'pending' && (
          <div className="pd-detail-block">
            <h3>Milloin tilaus on valmis?</h3>
            <div className="pd-chips">
              {READY_OPTIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className={`pd-chip${readyMinutes === minutes ? ' is-active' : ''}`}
                  onClick={() => setReadyMinutes(minutes)}
                >
                  {minutes} min
                </button>
              ))}
            </div>
            {storeStatus.busy && <p className="pd-muted">Kiireinen tila: oletusaikaan lisätty {storeStatus.busy.extra} min.</p>}
          </div>
        )}

        {active && order.status !== 'ready' && (
          <div className="pd-detail-block">
            <h3>Myöhästyykö tilaus?</h3>
            <div className="pd-chips">
              {DELAY_OPTIONS.map((minutes) => (
                <button key={minutes} type="button" className="pd-chip" disabled={busy} onClick={() => addTime(minutes)}>
                  +{minutes} min
                </button>
              ))}
            </div>
            <p className="pd-muted">Uusi valmistumisaika näkyy heti asiakkaan seurannassa.</p>
          </div>
        )}

        <ErrorNote>{error}</ErrorNote>

        <div className="pd-detail-block">
          <h3>Tuotteet</h3>
          <ul className="pd-lines">
            {(order.order_items ?? []).map((line) => {
              const markedSoldOut = soldOut.includes(line.menu_item_id)
              return (
                <li key={line.id}>
                  <span className="pd-lines__qty">{line.quantity}×</span>
                  <span className="pd-lines__name">
                    {line.name}
                    {line.selected_options?.length > 0 && (
                      <span className="pd-lines__options">{line.selected_options.map((o) => o.name).join(', ')}</span>
                    )}
                  </span>
                  <span className="pd-lines__price">{formatPrice(lineTotalCents(line))}</span>
                  {(order.status === 'pending' || active) && line.menu_item_id && (
                    <button
                      type="button"
                      className="pd-lines__soldout"
                      disabled={markedSoldOut}
                      onClick={() => markSoldOut(line)}
                      title="Merkitse tuote loppuneeksi ruokalistalta"
                    >
                      <Ban size={13} aria-hidden="true" /> {markedSoldOut ? 'Loppu' : 'Loppui'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="pd-totals">
            <div>
              <span>Tuotteet</span>
              <span>{formatPrice(order.subtotal_cents ?? 0)}</span>
            </div>
            {order.discount_cents > 0 && (
              <div>
                <span>Alennus{order.promo_code ? ` (${order.promo_code})` : ''}</span>
                <span>−{formatPrice(order.discount_cents)}</span>
              </div>
            )}
            <div className="pd-totals__strong">
              <span>Ravintolalle</span>
              <span>{formatPrice(restaurantShareCents(order))}</span>
            </div>
            <div className="pd-totals__muted">
              <span>Asiakas maksoi yhteensä</span>
              <span>{formatPrice(order.total_cents ?? 0)}</span>
            </div>
          </div>
        </div>

        <div className="pd-detail-block">
          <h3>Asiakas</h3>
          <div className="pd-customer">
            <strong>{order.delivery_name || 'Asiakas'}</strong>
            {order.delivery_phone && (
              <a className="pd-customer__line" href={`tel:${order.delivery_phone}`}>
                <Phone size={15} aria-hidden="true" /> {order.delivery_phone}
              </a>
            )}
            {isDelivery && order.delivery_address && (
              <span className="pd-customer__line">
                <MapPin size={15} aria-hidden="true" /> {order.delivery_address}
              </span>
            )}
          </div>
          {order.delivery_notes && (
            <p className="pd-note">
              <MessageSquareText size={15} aria-hidden="true" /> {order.delivery_notes}
            </p>
          )}
        </div>

        <div className="pd-detail-actions">
          <button type="button" className="pd-btn pd-btn--secondary" onClick={() => printOrderTicket(order, restaurant.name)}>
            <Printer size={16} aria-hidden="true" /> Tulosta tilauslappu
          </button>
          {isOrderCancellable(order.status) && order.status !== 'pending' && (
            <button type="button" className="pd-btn pd-btn--ghost pd-btn--danger-text" onClick={() => setShowReject(true)}>
              Peru tilaus
            </button>
          )}
        </div>
      </div>

      {showReject && (
        <RejectModal
          order={order}
          busy={busy}
          midway={order.status !== 'pending'}
          onConfirm={reject}
          onClose={() => setShowReject(false)}
        />
      )}
    </>
  )

  const showFooter = order.status === 'pending' || active

  if (inline) {
    return (
      <section className="pd-order-pane" aria-label={`Tilaus ${order.order_number}`}>
        <header className="pd-drawer__head pd-order-pane__head">
          <div>
            <h2>
              {order.order_number} · {order.delivery_name?.split(' ')[0] || 'Asiakas'}
            </h2>
            <p>{formatDateTime(order.created_at)}</p>
          </div>
        </header>
        <div className="pd-drawer__body pd-order-pane__body">{body}</div>
        {showFooter && <footer className="pd-drawer__foot pd-order-pane__foot">{footer}</footer>}
      </section>
    )
  }

  return (
    <Drawer
      title={`Tilaus ${order.order_number}`}
      subtitle={formatDateTime(order.created_at)}
      onClose={onClose}
      footer={showFooter ? footer : null}
    >
      {body}
    </Drawer>
  )
}
