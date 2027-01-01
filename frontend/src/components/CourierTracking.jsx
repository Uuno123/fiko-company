import { useEffect, useState } from 'react'
import { ChevronRight, ArrowLeft } from 'lucide-react'
import { CourierAvatar } from './CourierAvatar.jsx'
import CourierProfileSheet from './CourierProfileSheet.jsx'
import DeliveryRouteMap from './DeliveryRouteMap.jsx'
import OrderDetailsSheet from './OrderDetailsSheet.jsx'
import { ScoreSmiley } from './Smiley.jsx'
import { formatPrice } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { VEHICLE_LABELS, fetchAcceptedBid } from '../lib/deliveryBids.js'
import { COURIER_ACTIVE_STATUSES, courierPickupAt, estimatedArrivalAt } from '../lib/orderStatus.js'
import { courierHasFood, useCourierPosition } from '../lib/courierTracking.js'
import './CourierTracking.css'

const STEPS = ['Tilattu', 'Hyväksytty', 'Valmistus', 'Matkalla']

// Näytetäänkö tämä näkymä: kuljetuksesta on sovittu ja toimitus on kesken.
export function hasActiveCourier(order) {
  return (
    order.delivery_method === 'delivery' &&
    order.status !== 'cancelled' &&
    COURIER_ACTIVE_STATUSES.includes(order.courier_status)
  )
}

function clock(date) {
  return date.toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
}

function stepIndexOf(order) {
  if (order.courier_status === 'picked_up') return 3
  // Ruoka voi olla valmis, mutta matka alkaa vasta noudosta.
  return { pending: 0, confirmed: 1 }[order.status] ?? 2
}

function statusText(order, name) {
  if (order.courier_status === 'picked_up') return `${name} on hakenut ruokasi ja tulee luoksesi.`
  if (order.status === 'pending') return 'Odotamme vielä, että ravintola hyväksyy tilauksesi.'
  if (order.courier_status === 'at_restaurant') return `${name} on ravintolassa ja saa ruokasi pian.`
  const pickupAt = courierPickupAt(order)
  const pickup =
    pickupAt && pickupAt.getTime() > Date.now() ? `${name} hakee sen noin ${clock(pickupAt)}.` : `${name} hakee sen pian.`
  if (order.status === 'confirmed') return `Ravintola hyväksyi tilauksesi. ${pickup}`
  if (order.status === 'preparing') return `Ruokaasi valmistetaan. ${pickup}`
  return `Ruokasi on valmis. ${pickup}`
}

// Seuranta, kun ravintola ja kuljettaja ovat mukana (käyttäjän valinta
// 27.12.2026): kartta, kuljettajan kuva kaaren päällä kuten ravintolasivun logo,
// saapumisaika ja sovittu hinta isolla. Kuva avaa kuljettajan profiilin.
export default function CourierTracking({ order, onClose, children }) {
  const [bid, setBid] = useState(null)
  const [sheet, setSheet] = useState(null) // 'details' | 'courier'
  const [, tick] = useState(0)
  const position = useCourierPosition(order)

  useEffect(() => {
    let cancelled = false
    setBid(null)
    fetchAcceptedBid(order.id).then((data) => !cancelled && setBid(data))
    return () => {
      cancelled = true
    }
  }, [order.id, order.courier_id])

  // Ajat vanhenevat ruudulla: piirretään uudelleen puolen minuutin välein.
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(timer)
  }, [])

  const name = bid?.courier_name?.trim().split(/\s+/)[0] || 'Kuljettaja'
  const hasRating = bid?.courier_review_count > 0 && bid.courier_rating != null
  const arrivalAt = order.status === 'pending' ? null : estimatedArrivalAt(order)
  const priceCents = order.delivery_price_cents ?? bid?.price_cents ?? null
  const stepIndex = stepIndexOf(order)
  const avatar = <CourierAvatar name={bid?.courier_name} photoPath={bid?.courier_photo_path} vehicle={bid?.vehicle} large />

  return (
    <div className="courier-tracking">
      <div className="courier-tracking__map">
        <DeliveryRouteMap
          restaurant={order.restaurants}
          destination={{ lat: order.delivery_lat, lng: order.delivery_lng, address: order.delivery_address }}
          bottomInset={56}
          showEta={false}
          courier={position}
          hideRestaurant={courierHasFood(order)}
          gestures="greedy"
        />
      </div>
      <button type="button" className="courier-tracking__close" aria-label="Sulje" onClick={onClose}>
        <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
      </button>

      <section className="courier-tracking__body">
        {bid ? (
          <button
            type="button"
            className="courier-tracking__photo"
            aria-label={`Kuljettajan ${name} profiili`}
            onClick={() => setSheet('courier')}
          >
            {avatar}
          </button>
        ) : (
          <span className="courier-tracking__photo">{avatar}</span>
        )}
        <h2>{order.courier_status === 'picked_up' ? `${name} on matkalla` : `${name} tuo ruokasi`}</h2>
        {bid && (
          <p className="courier-tracking__meta">
            {hasRating ? (
              <span>
                <strong>{formatStars(bid.courier_rating)}</strong>
                <ScoreSmiley rating={bid.courier_rating} size={14} />({bid.courier_review_count})
              </span>
            ) : (
              <span>Uusi kuljettaja</span>
            )}
            {VEHICLE_LABELS[bid.vehicle] && <span>{VEHICLE_LABELS[bid.vehicle]}</span>}
          </p>
        )}

        {(arrivalAt || priceCents != null) && (
          <dl>
            {arrivalAt && (
              <div>
                <dt>Perillä noin</dt>
                <dd>{arrivalAt.getTime() > Date.now() ? clock(arrivalAt) : 'Pian'}</dd>
              </div>
            )}
            {priceCents != null && (
              <div>
                <dt>Sovittu hinta</dt>
                <dd>{formatPrice(priceCents)}</dd>
              </div>
            )}
          </dl>
        )}

        <div
          className="courier-tracking__steps"
          role="img"
          aria-label={`Vaihe ${stepIndex + 1}/${STEPS.length}: ${STEPS[stepIndex]}`}
        >
          {STEPS.map((step, i) => (
            <i key={step} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-now' : undefined} />
          ))}
        </div>
        <p className="courier-tracking__status" aria-live="polite">
          {statusText(order, name)}
        </p>

        <button type="button" className="courier-tracking__row" onClick={() => setSheet('details')}>
          Tilauksen tiedot
          <span>{formatPrice(order.total_cents)}</span>
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <a className="courier-tracking__row" href="mailto:tuki@bidrop.fi">
          Asiakastuki
          <span />
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </a>
        {children}
      </section>

      {sheet === 'details' && (
        <OrderDetailsSheet
          // Sovitun kuljetuksen hinta on jo tilauksen summassa (0058), ja ikkuna laskee sen päälle.
          order={{ ...order, total_cents: order.total_cents - (order.delivery_fee_cents ?? 0) }}
          deliveryCents={order.delivery_fee_cents ?? 0}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'courier' && bid && <CourierProfileSheet bid={bid} onClose={() => setSheet(null)} />}
    </div>
  )
}
