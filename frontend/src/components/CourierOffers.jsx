import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUp, ChevronRight, Star, ArrowLeft } from 'lucide-react'
import BottomSheet from './BottomSheet.jsx'
import CourierProfileSheet from './CourierProfileSheet.jsx'
import { cleanPriceInput, formatDistance, formatPrice } from '../lib/format.js'
import { DELIVERY_PRICE_RANGE } from '../lib/delivery.js'
import { isBidInRange, parseBidInput } from '../lib/deliveryTime.js'
import { formatStars } from '../lib/score.js'
import {
  VEHICLE_LABELS,
  acceptBid,
  bidErrorText,
  fetchBidCourierProfile,
  setDeliveryOffer,
  useDeliveryNegotiation,
} from '../lib/deliveryBids.js'
import './CourierOffers.css'

// Kuljettajan valinta listana (käyttäjän valinta 29.12.2026, demo 1; aiemmin
// keskustelu). Tarjoukset riveinä, rivi avaa kuljettajan ja hyväksynnän, ja
// tilauksen tiedot tuotekuvineen näkyvät samalla sivulla. Kassan jälkeen
// (Cart.jsx) ja tilauksen seurannassa (OrderTrackingModal.jsx).
const QUICK_PRICES = [200, 250, 300]

function useSecondsLeft(expiresAt) {
  const target = expiresAt ? Date.parse(expiresAt) : NaN
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!Number.isFinite(target)) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [target])
  return Number.isFinite(target) ? Math.max(0, Math.ceil((target - now) / 1000)) : null
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

function CourierMeta({ bid }) {
  const rated = (bid.courier_review_count ?? 0) > 0 && bid.courier_rating != null
  const facts = [VEHICLE_LABELS[bid.vehicle], formatDistance(bid.distance_km)].filter(Boolean)
  return (
    <span className="offers__meta">
      {rated && <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />}
      {[rated ? formatStars(bid.courier_rating) : 'Uusi kuljettaja', ...facts].join(' · ')}
    </span>
  )
}

// Oma hinta chattina (käyttäjä 29.12.2026), tarjoukset pysyvät listana. Hinta
// näkyy kaikille kuljettajille ja ensimmäinen hyväksyjä valitaan heti.
function OwnPriceChat({ offer, cheapestBid, onSend, onClose }) {
  const [log, setLog] = useState(() => [
    { from: 'bot', text: 'Paljonko haluat maksaa kuljetuksesta? Hinta näkyy kaikille kuljettajille, ja ensimmäinen, joka hyväksyy sen, valitaan heti.' },
    ...(offer != null ? [{ from: 'bot', text: `Hintasi on nyt ${formatPrice(offer)}. Voit vaihtaa sen.` }] : []),
  ])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const endRef = useRef(null)
  const cheapest = cheapestBid?.price_cents ?? Infinity
  const quick = QUICK_PRICES.filter((cents) => cents < cheapest && cents !== offer)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [log, sending])

  const say = (...messages) => setLog((current) => [...current, ...messages])

  async function send(cents) {
    if (sending || cents == null) return
    setDraft('')
    say({ from: 'me', text: formatPrice(cents) })
    if (!isBidInRange(cents)) return say({ from: 'bot', text: `Hinnan pitää olla ${DELIVERY_PRICE_RANGE}.` })
    if (cents === offer) return say({ from: 'bot', text: `Hintasi on jo ${formatPrice(cents)}.` })
    // Kuljettaja tarjoaa jo saman tai halvemman: omalla hinnalla vain maksaisi enemmän.
    if (cents >= cheapest) {
      return say({ from: 'bot', text: `${cheapestBid.courier_name} tarjoaa jo ${formatPrice(cheapest)}. Voit hyväksyä sen listasta tai ehdottaa vähemmän.` })
    }
    setSending(true)
    try {
      await onSend(cents)
      say({ from: 'bot', text: `Selvä, ${formatPrice(cents)} näkyy nyt kuljettajille.` })
    } catch (err) {
      say({ from: 'bot', text: bidErrorText(err) })
    } finally {
      setSending(false)
    }
  }

  return createPortal(
    <BottomSheet
      compact
      onClose={onClose}
      labelledBy="own-price-title"
      footer={
        <form
          className="own-price__form"
          onSubmit={(e) => {
            e.preventDefault()
            send(parseBidInput(draft))
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(cleanPriceInput(e.target.value))}
            inputMode="decimal"
            enterKeyHint="send"
            autoComplete="off"
            placeholder="Kirjoita hinta, esim. 3 €"
            aria-label="Oma hinta euroina"
          />
          <button type="submit" aria-label="Lähetä hinta" disabled={sending || parseBidInput(draft) == null}>
            <ArrowUp size={20} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </form>
      }
    >
      <div className="own-price">
        <h2 id="own-price-title">Ehdota omaa hintaa</h2>
        <div className="own-price__log" role="log" aria-live="polite">
          {log.map((message, index) => (
            <div key={index} className={`own-price__row own-price__row--${message.from}`}>
              {message.from === 'bot' && <img src="/bidrop-app-icon.png" alt="Bidrop" />}
              <p>{message.text}</p>
            </div>
          ))}
          {sending && (
            <div className="own-price__row own-price__row--bot">
              <img src="/bidrop-app-icon.png" alt="Bidrop" />
              <p className="own-price__typing" aria-label="Lähetetään">
                <i />
                <i />
                <i />
              </p>
            </div>
          )}
          {!sending && quick.length > 0 && (
            <div className="own-price__quick">
              {quick.map((cents) => (
                <button type="button" key={cents} onClick={() => send(cents)}>
                  {formatPrice(cents)}
                </button>
              ))}
            </div>
          )}
          <span ref={endRef} />
        </div>
      </div>
    </BottomSheet>,
    document.body,
  )
}

// details: tilaus tuotteineen. deliveryCents: sovittu hinta, null = ei vielä
// sovittu. searching: hinnasta sovitaan juuri nyt.
function OrderSummary({ details, deliveryCents, searching }) {
  const items = details.order_items ?? []
  const linePrice = (line) => (line.unit_price_cents ?? line.price_cents) * line.quantity
  const sums = [
    ['Tuotteet', formatPrice(items.reduce((sum, line) => sum + linePrice(line), 0))],
    details.discount_cents > 0 && ['Alennus', `−${formatPrice(details.discount_cents)}`],
    details.service_fee_cents > 0 && ['Palvelumaksu', formatPrice(details.service_fee_cents)],
    deliveryCents != null ? ['Kuljetus', formatPrice(deliveryCents)] : searching && ['Kuljetus', 'Sovitaan nyt'],
  ].filter(Boolean)
  const facts = [
    ['Toimitus', details.delivery_address],
    ['Ohjeet kuljettajalle', details.delivery_notes?.split(' - ').join(', ')],
    ['Tilausnumero', details.order_number],
  ].filter(([, value]) => value)
  return (
    <section className="offers__order" aria-labelledby="offers-order-title">
      <h2 id="offers-order-title">Tilauksesi</h2>
      <p className="offers__muted">{details.restaurants?.name ?? 'Ravintola'}</p>
      <ul>
        {items.map((line, index) => {
          const image = line.image_url ?? line.menu_items?.image_url
          return (
            <li key={line.id ?? index}>
              {image && <img src={image} alt="" />}
              <span>
                <b>{line.quantity > 1 ? `${line.quantity} × ${line.name}` : line.name}</b>
                {line.selected_options?.length > 0 && <small>{line.selected_options.map((o) => o.name).join(', ')}</small>}
                <span>{formatPrice(linePrice(line))}</span>
              </span>
            </li>
          )
        })}
      </ul>
      <dl className="offers__sums">
        {sums.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className="is-total">
          <dt>Yhteensä</dt>
          <dd>{formatPrice(details.total_cents + (deliveryCents ?? 0))}</dd>
        </div>
      </dl>
      <dl className="offers__facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// Pelkkä näkymä: tiedot ja toiminnot annetaan ulkoa (esikatselu käyttää samaa).
export function CourierOffersView({
  order,
  offeredBids,
  acceptedBid,
  loaded,
  details,
  extra,
  doneAction,
  onClose,
  onAccept,
  onOffer,
  loadProfile,
}) {
  const secondsLeft = useSecondsLeft(order?.bidding_expires_at)
  const [opened, setOpened] = useState(null)
  const [ownOpen, setOwnOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const status = order?.status
  const waiting = status === 'awaiting_courier'
  const expired = waiting && secondsLeft === 0
  const open = waiting && !expired
  const cancelled = status === 'cancelled'
  const agreed = Boolean(order) && !waiting && !cancelled
  const offer = order?.customer_offer_cents ?? null
  const agreedCents = agreed ? (order.delivery_price_cents ?? acceptedBid?.price_cents ?? null) : null

  // Avatun kuljettajan hinta muuttui tai tarjous peruttiin: paneeli suljetaan ja
  // asia kerrotaan, jotta vahingossa ei hyväksytä eri hintaa kuin näkyi.
  const live = opened && offeredBids.find((bid) => bid.id === opened.id)
  const stale = Boolean(opened) && !busy && (!open || live?.price_cents !== opened.price_cents)
  useEffect(() => {
    if (!stale) return
    setOpened(null)
    if (!open) return
    setNotice(
      live
        ? `${live.courier_name} muutti hintaa. Uusi hinta on ${formatPrice(live.price_cents)}.`
        : `${opened.courier_name} ei ole enää saatavilla.`,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale])

  async function run(action) {
    if (busy) return
    setBusy(true)
    setNotice('')
    try {
      await action()
    } catch (err) {
      setNotice(bidErrorText(err))
    } finally {
      setOpened(null)
      setBusy(false)
    }
  }

  const title = expired
    ? 'Aika päättyi'
    : cancelled
      ? 'Tilaus peruttiin'
      : agreed
        ? `${acceptedBid?.courier_name ?? 'Kuljettaja'} tuo ruoan`
        : offeredBids.length
          ? 'Valitse kuljettaja'
          : 'Etsitään kuljettajaa'

  return (
    <div className="offers">
      <div className="offers__top">
        <button type="button" aria-label="Sulje" onClick={onClose}>
          <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <div className="offers__body">
        <h1>{title}</h1>

        {open && secondsLeft != null && (
          <p className="offers__muted">
            Aikaa valita <strong>{clock(secondsLeft)}</strong>
          </p>
        )}
        {(expired || cancelled) && (
          <p className="offers__muted">
            {cancelled && order.cancel_reason === 'customer_cancelled'
              ? 'Peruit tilauksen ennen kuin kuljetuksesta sovittiin.'
              : 'Kuljettajaa ei ehditty valita ajoissa.'}{' '}
            Tilauksesta ei veloiteta mitään.
          </p>
        )}
        {agreed && (
          <>
            {acceptedBid && <CourierMeta bid={acceptedBid} />}
            {agreedCents != null && <strong className="offers__price">{formatPrice(agreedCents)}</strong>}
            <p className="offers__muted">
              {status === 'pending' ? 'Odotetaan, että ravintola vahvistaa tilauksen.' : 'Ravintola on vahvistanut tilauksen.'}
            </p>
          </>
        )}

        <p className="offers__notice" role="status">
          {notice}
        </p>

        {(open || !order) && (
          <div className="offers__list" aria-live="polite">
            {offer != null && (
              <div className="offers__own">
                <span>
                  <b>Oma hintasi {formatPrice(offer)}</b>
                  <small>Näkyy kuljettajille</small>
                </span>
                <button type="button" disabled={busy} onClick={() => run(() => onOffer(null))}>
                  Poista
                </button>
              </div>
            )}
            {offeredBids.map((bid) => (
              <button type="button" className="offers__row" key={bid.id} disabled={busy} onClick={() => setOpened(bid)}>
                <span>
                  <b>{bid.courier_name}</b>
                  <CourierMeta bid={bid} />
                </span>
                <strong>{formatPrice(bid.price_cents)}</strong>
                <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            ))}
            {offeredBids.length === 0 && (
              <p className="offers__empty">{loaded && order ? 'Odotetaan ensimmäistä tarjousta' : 'Ladataan…'}</p>
            )}
          </div>
        )}

        {details && <OrderSummary details={details} deliveryCents={agreedCents} searching={open || !order} />}
        {extra}
      </div>

      {open ? (
        <div className="offers__bar">
          <button type="button" className="offers__cta" disabled={busy} onClick={() => setOwnOpen(true)}>
            {offer != null ? 'Muuta omaa hintaa' : 'Ehdota omaa hintaa'}
          </button>
        </div>
      ) : (
        order && doneAction && <div className="offers__bar">{doneAction}</div>
      )}

      {ownOpen && open && (
        <OwnPriceChat offer={offer} cheapestBid={offeredBids[0]} onSend={onOffer} onClose={() => setOwnOpen(false)} />
      )}

      {opened && !stale && (
        <CourierProfileSheet
          bid={opened}
          distance={formatDistance(opened.distance_km)}
          disabled={busy}
          loadProfile={loadProfile}
          onAccept={(bid) => run(() => onAccept(bid.id))}
          onClose={() => setOpened(null)}
        />
      )}
    </div>
  )
}

// extra: lisärivit tilauksen alle (korin muut ravintolat). doneAction: alapalkin
// nappi, kun hinnasta on sovittu tai tilaus peruuntui.
export default function CourierOffers({ orderId, details = null, extra = null, doneAction = null, onClose }) {
  const { refresh, ...negotiation } = useDeliveryNegotiation(orderId)
  // Tilanne haetaan uudelleen myös virheen jälkeen: tarjous on voinut muuttua.
  const andRefresh = (action) => async (value) => {
    try {
      await action(value)
    } finally {
      await refresh()
    }
  }
  return (
    <CourierOffersView
      {...negotiation}
      details={details}
      extra={extra}
      doneAction={doneAction}
      onClose={onClose}
      onAccept={andRefresh(acceptBid)}
      onOffer={andRefresh((cents) => setDeliveryOffer(orderId, cents))}
      loadProfile={fetchBidCourierProfile}
    />
  )
}
