import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronRight, ChevronUp } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import { useDeliveryNegotiation } from '../lib/deliveryBids.js'
import { customerStatusLabel, estimatedArrivalAt, isOrderInProgress } from '../lib/orderStatus.js'
import OrderChangeNotice from './OrderChangeNotice.jsx'
import OrderTrackingModal from './OrderTrackingModal.jsx'
import BottomSheet from './BottomSheet.jsx'
import { IN_PROGRESS_FILTER } from '../lib/activeOrders.js'
import { setOrderBar, useOrderBar } from '../lib/orderBar.js'
import { useBottomBarSlide } from '../lib/useBottomBarSlide.js'
import { restaurantThumb } from '../lib/brandLogos.js'
import './AdBar.css'
import './OrderPicker.css'


// ── Ilmoitukset muutoksista, joita asiakas ei itse tehnyt ────────────────────
// Ravintola perui tilauksen tai kuljettaja luopui keikasta (migraatio 0045).
// Kukin tapahtuma näytetään kerran: kuitatut tallennetaan selaimeen.
const SEEN_NOTICES_KEY = 'delivo-order-notices-seen'
// Peruutus ilmoitetaan myös, jos asiakas avaa sivun vasta myöhemmin.
const CANCELLED_LOOKBACK_MS = 6 * 60 * 60_000
const RELEASE_NOTICE_MS = 10 * 60_000

function loadSeenNotices() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_NOTICES_KEY)) ?? []
  } catch {
    return []
  }
}

function markNoticeSeen(key) {
  try {
    const seen = loadSeenNotices().filter((item) => item !== key)
    localStorage.setItem(SEEN_NOTICES_KEY, JSON.stringify([key, ...seen].slice(0, 50)))
  } catch {
    // Ei tallennustilaa - ilmoitus voi näkyä uudelleen seuraavalla latauksella.
  }
}

function noticeForOrder(row) {
  if (!row?.id) return null
  // Oman peruutuksen asiakas tietää jo.
  if (row.status === 'cancelled' && row.cancel_reason === 'customer_cancelled') return null
  if (row.status === 'cancelled') return { key: `cancelled:${row.id}`, kind: 'cancelled', order: row }
  const releasedAt = row.courier_released_at ? Date.parse(row.courier_released_at) : NaN
  if (!row.courier_id && Date.now() - releasedAt < RELEASE_NOTICE_MS && isOrderInProgress(row)) {
    return { key: `released:${row.id}:${row.courier_released_at}`, kind: 'released', order: row }
  }
  return null
}

function minutesLeft(order, now) {
  const arrival = estimatedArrivalAt(order)
  if (!arrival) return null
  return Math.max(Math.ceil((arrival.getTime() - now) / 60_000), 0)
}

function ActiveOrderBubble() {
  const { session, isAuthenticated } = useAuth()
  const location = useLocation()
  // Kaikki käynnissä olevat tilaukset, uusin ensin. Kun niitä on useampi,
  // palkki avaa ensin valinnan, mitä tilausta seurataan (12.12.2026).
  const [dbOrders, setDbOrders] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [showPicker, setShowPicker] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [notice, setNotice] = useState(null)
  const [now, setNow] = useState(() => Date.now())

  // Minuutit ja simuloidun tilauksen tila päivittyvät ilman sivun latausta.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!isAuthenticated || !session) {
      setDbOrders([])
      return
    }
    let cancelled = false

    function fetchActiveOrder() {
      supabase
        .from('orders')
        .select(
          'id, order_number, status, delivery_method, created_at, placed_at, estimated_ready_at, delivery_lat, delivery_lng, delivery_address, delivery_notes, total_cents, delivery_fee_cents, service_fee_cents, discount_cents, promo_code, bidding_expires_at, customer_offer_cents, delivery_price_cents, courier_id, courier_status, courier_arrive_by, courier_released_at, delivery_eta, cancel_reason, order_items(*, menu_items(image_url)), restaurants(*)',
        )
        .eq('customer_id', session.user.id)
        .or(IN_PROGRESS_FILTER)
        .order('created_at', { ascending: false })
        .limit(10)
        .then(({ data }) => {
          if (cancelled) return
          setDbOrders(data ?? [])
        })
    }

    function showNoticeFor(row) {
      const next = noticeForOrder(row)
      if (next && !loadSeenNotices().includes(next.key)) setNotice(next)
    }

    fetchActiveOrder()

    // Peruutus, joka tapahtui kun asiakas ei ollut sivulla.
    supabase
      .from('orders')
      .select('id, order_number, status, cancel_reason')
      .eq('customer_id', session.user.id)
      .eq('status', 'cancelled')
      .gte('updated_at', new Date(Date.now() - CANCELLED_LOOKBACK_MS).toISOString())
      .order('updated_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (!cancelled) showNoticeFor(data?.[0])
      })

    const channel = supabase
      .channel(`active-order-${session.user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `customer_id=eq.${session.user.id}` },
        (payload) => {
          if (payload.eventType === 'UPDATE') showNoticeFor(payload.new)
          fetchActiveOrder()
        },
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [isAuthenticated, session])

  const order = dbOrders.find((row) => row.id === selectedId) ?? dbOrders[0] ?? null
  const manyOrders = dbOrders.length > 1
  // Kuljettajien hintatarjoukset kuplan otsikkoon (migraatio 0058).
  const awaitingCourier = order?.status === 'awaiting_courier'
  const { offeredBids } = useDeliveryNegotiation(awaitingCourier ? order.id : null)

  // Mustan alapalkin teksti (OrderBar).
  useEffect(() => {
    if (!order) {
      setOrderBar(null)
      return
    }
    const left = minutesLeft(order, now)
    const state = awaitingCourier
      ? offeredBids.length > 0
        ? `${offeredBids.length} ${offeredBids.length === 1 ? 'tarjous' : 'tarjousta'}, valitse kuljettaja`
        : 'Etsitään kuljettajaa'
      : `${customerStatusLabel(order)}${left > 0 ? ` · n. ${left} min` : ''}`
    setOrderBar({
      title: manyOrders ? `${dbOrders.length} tilausta käynnissä` : 'Tilaus käynnissä',
      text: `${order.restaurants?.name ? `${order.restaurants.name} · ` : ''}${state}`,
    })
  }, [order, now, awaitingCourier, offeredBids.length, manyOrders, dbOrders.length])
  useEffect(() => () => setOrderBar(null), [])

  function openTracking() {
    if (manyOrders) setShowPicker(true)
    else setShowModal(true)
  }

  function pickOrder(id) {
    setSelectedId(id)
    setShowPicker(false)
    setShowModal(true)
  }

  const picker = showPicker ? (
    <OrderPicker orders={dbOrders} now={now} onPick={pickOrder} onClose={() => setShowPicker(false)} />
  ) : null

  const dismissNotice = useCallback(() => {
    if (notice) markNoticeSeen(notice.key)
    setNotice(null)
  }, [notice])

  // Musta alapalkki joka sivulla, kun tilaus on käynnissä (käyttäjä 26.12.2026;
  // yläpalkin kello poistettu). Ei kumppanipuolella eikä kassalla, jossa
  // alareunassa on maksunappi ja tilauksen jälkeen oma seurantanäkymä.
  const onPartnerSide =
    location.pathname.startsWith('/kumppani') || location.pathname.startsWith('/__preview-dashboard')
  const noticeElement = notice && !onPartnerSide ? <OrderChangeNotice notice={notice} onClose={dismissNotice} /> : null

  if (!order || onPartnerSide || location.pathname === '/ostoskori') return noticeElement

  return (
    <>
      <OrderBar onOpen={openTracking} />
      {showModal && <OrderTrackingModal order={order} onClose={() => setShowModal(false)} />}
      {picker}
      {noticeElement}
    </>
  )
}

function OrderBar({ onOpen }) {
  const bar = useOrderBar()
  useBottomBarSlide(Boolean(bar))
  if (!bar) return null
  return (
    <button type="button" className="ad-bar ad-bar--order" aria-haspopup="dialog" onClick={onOpen}>
      <span className="ad-bar__text">
        <strong>{bar.title}</strong>
        <span>{bar.text}</span>
      </span>
      <span className="ad-bar__arrow" aria-hidden="true">
        <ChevronUp size={22} strokeWidth={2.2} />
      </span>
    </button>
  )
}

// Valinta, kun käynnissä on useampi tilaus: ravintolan logo, nimi ja tila.
function OrderPicker({ orders, now, onPick, onClose }) {
  return (
    <BottomSheet onClose={onClose} labelledBy="order-picker-title" compact>
      <div className="order-picker">
        <h2 id="order-picker-title" className="order-picker__title">
          Käynnissä olevat tilaukset
        </h2>
        <ul className="order-picker__list">
          {orders.map((row) => {
            const name = row.restaurants?.name ?? 'Tilaus'
            const thumb = restaurantThumb(row.restaurants?.name, row.restaurants?.image_url)
            const minutes = minutesLeft(row, now)
            const eta = row.status !== 'awaiting_courier' && minutes != null && minutes > 0 ? ` · n. ${minutes} min` : ''
            return (
              <li key={row.id}>
                <button type="button" className="order-picker__row" onClick={() => onPick(row.id)}>
                  <span className="order-picker__thumb">
                    {thumb ? (
                      <img
                        src={thumb.src}
                        alt=""
                        className={thumb.logo ? 'brand-thumb-logo' : undefined}
                        style={thumb.style}
                      />
                    ) : (
                      name.trim().charAt(0).toUpperCase()
                    )}
                  </span>
                  <span className="order-picker__text">
                    <strong>{name}</strong>
                    <small>
                      {customerStatusLabel(row)}
                      {eta}
                    </small>
                  </span>
                  <ChevronRight size={18} strokeWidth={2} aria-hidden="true" className="order-picker__chevron" />
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </BottomSheet>
  )
}

export default ActiveOrderBubble
