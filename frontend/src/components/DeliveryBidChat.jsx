import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, Star, UserRound } from 'lucide-react'
import { CourierAvatar } from './CourierAvatar.jsx'
import CourierProfileSheet from './CourierProfileSheet.jsx'
import OrderDetailsSheet from './OrderDetailsSheet.jsx'
import { cleanPriceInput, formatPrice } from '../lib/format.js'
import { DELIVERY_BID, isBidInRange, parseBidInput } from '../lib/deliveryTime.js'
import { formatStars } from '../lib/score.js'
import { acceptBid, bidErrorText, setDeliveryOffer, useDeliveryNegotiation } from '../lib/deliveryBids.js'
import './DeliveryBidChat.css'

// Kuljetushinnan sopiminen keskusteluna (käyttäjä 26.12.2026: sama kuin mainoksen
// esimerkissä, AdChat.jsx). Viestit muodostetaan oikeista tarjouksista: kuljettajan
// tarjous, sen muutos tai peruutus ja asiakkaan oma hinta. Näkyy kassan jälkeen
// (Cart.jsx) ja tilauksen seurannassa (OrderTrackingModal.jsx).
const QUICK_OFFERS = [200, 300]
const RANGE = `${formatPrice(DELIVERY_BID.minCents)} – ${formatPrice(DELIVERY_BID.maxCents)}`
const EMPTY_LOG = { items: [], prices: {}, names: {}, offer: null }

function formatKm(km) {
  if (!Number.isFinite(km)) return null
  return km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : `${km.toFixed(1).replace('.', ',')} km`
}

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

// Lisää keskusteluun vain sen, mikä on muuttunut edellisestä tilanteesta.
function syncLog(log, bids, offer) {
  const items = []
  const prices = {}
  const names = { ...log.names }
  const byTime = [...bids].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  for (const bid of byTime) {
    prices[bid.id] = bid.price_cents
    names[bid.id] = bid.courier_name
    const before = log.prices[bid.id]
    if (before === bid.price_cents) continue
    const text =
      before == null ? `Tuon ruoan hintaan ${formatPrice(bid.price_cents)}.` : `Uusi hintani on ${formatPrice(bid.price_cents)}.`
    items.push({ bid, text })
  }
  for (const id of Object.keys(log.prices)) {
    if (!(id in prices)) items.push({ from: 'bot', text: `${names[id]} ei ole enää saatavilla.` })
  }
  if (offer !== log.offer) {
    if (offer == null) items.push({ from: 'me', text: 'Poistan tarjoukseni' })
    else {
      items.push(
        { from: 'me', text: `Tarjoan ${formatPrice(offer)}` },
        { from: 'bot', text: 'Tarjouksesi näkyy nyt kuljettajille. Ensimmäinen, joka hyväksyy sen, valitaan heti.' },
      )
    }
  }
  return items.length ? { items: [...log.items, ...items], prices, names, offer } : log
}

function Message({ from, bid, typing = false, onProfile, children }) {
  const rated = bid && (bid.courier_review_count ?? 0) > 0 && bid.courier_rating != null
  return (
    <div className={`bid-chat__row bid-chat__row--${from === 'me' ? 'me' : 'them'}`}>
      {bid ? (
        <button
          type="button"
          className="bid-chat__avatar"
          aria-label={`Katso profiili: ${bid.courier_name}`}
          onClick={() => onProfile(bid)}
        >
          <CourierAvatar name={bid.courier_name} photoPath={bid.courier_photo_path} vehicle={bid.vehicle} />
        </button>
      ) : (
        <span className="bid-chat__avatar" aria-hidden="true">
          {from === 'bot' ? <img src="/bidrop-app-icon.png" alt="" /> : <UserRound size={18} strokeWidth={2.2} />}
        </span>
      )}
      <div className="bid-chat__content">
        {bid ? (
          <button type="button" className="bid-chat__name bid-chat__name--link" onClick={() => onProfile(bid)}>
            {bid.courier_name}
            {rated ? (
              <>
                <Star size={12} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                {formatStars(bid.courier_rating)}
              </>
            ) : (
              <small>Uusi kuljettaja</small>
            )}
            <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : (
          <span className="bid-chat__name">{from === 'bot' ? 'Bidrop-botti' : 'Sinä'}</span>
        )}
        <p className={`bid-chat__msg${typing ? ' bid-chat__typing' : ''}`}>{children}</p>
      </div>
    </div>
  )
}

// details: tilaus tuotteineen Tilauksen tiedot -nappia varten.
// extra: lisärivi otsikon alle (esim. korissa olevat muut ravintolat).
// doneAction: nappi keskustelun loppuun, kun hinnasta on sovittu tai tilaus peruuntui.
export default function DeliveryBidChat({ orderId, details = null, extra = null, doneAction = null }) {
  const { order, offeredBids, acceptedBid, loaded, refresh } = useDeliveryNegotiation(orderId)
  const secondsLeft = useSecondsLeft(order?.bidding_expires_at)
  const [log, setLog] = useState(EMPTY_LOG)
  // Vahvistusta odottava valinta: { bid } = kuljettajan tarjous, { cents } = oma hinta.
  const [pending, setPending] = useState(null)
  const [openedBid, setProfileBid] = useState(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const logRef = useRef(null)
  const inputRef = useRef(null)

  const status = order?.status
  const waiting = status === 'awaiting_courier'
  const expired = waiting && secondsLeft === 0
  const open = waiting && !expired
  const offer = order?.customer_offer_cents ?? null

  // Tarjoukset avaimena: hook palauttaa joka kerta uuden taulukon.
  const bidsKey = offeredBids.map((bid) => `${bid.id}:${bid.price_cents}`).join('|')
  useEffect(() => {
    if (open) setLog((current) => syncLog(current, offeredBids, offer))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bidsKey, offer, open])

  // Vanhastakin viestistä avattu profiili näyttää kuljettajan uusimman hinnan.
  const liveBid = openedBid && offeredBids.find((bid) => bid.id === openedBid.id)
  const profileBid = liveBid ?? openedBid

  // Kuljettaja ehti muuttaa hintaa tai perua: vanhaa hintaa ei saa enää vahvistaa.
  const pendingValid =
    pending && open && (!pending.bid || offeredBids.some((b) => b.id === pending.bid.id && b.price_cents === pending.bid.price_cents))
  const choice = pendingValid ? pending : null

  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log, choice, status, expired, notice, loaded])

  async function run(action) {
    setBusy(true)
    setNotice('')
    try {
      await action()
      await refresh()
    } catch (err) {
      setNotice(bidErrorText(err))
      refresh()
    } finally {
      setPending(null)
      setBusy(false)
    }
  }

  function choose(next) {
    setNotice('')
    setProfileBid(null)
    setPending(next)
  }

  function submit(e) {
    e.preventDefault()
    const cents = parseBidInput(draft)
    if (cents == null || busy) return
    setDraft('')
    if (!isBidInRange(cents)) {
      setNotice(`Kuljetuksen hinta voi olla ${RANGE}. Kokeile uudelleen.`)
      return
    }
    if (cents === offer) {
      setNotice(`Tarjouksesi on jo ${formatPrice(cents)}.`)
      return
    }
    inputRef.current?.blur()
    choose({ cents })
  }

  const agreedCents = order?.delivery_price_cents ?? acceptedBid?.price_cents ?? null
  const cheapest = offeredBids[0]?.price_cents ?? Infinity
  const title = expired ? 'Aika päättyi' : !order || waiting ? (offeredBids.length ? 'Valitse kuljettaja' : 'Etsitään kuljettajaa') : status === 'cancelled' ? 'Tilaus peruttiin' : 'Hinta sovittu'

  return (
    <section className="bid-chat" aria-labelledby="bid-chat-title">
      <header className="bid-chat__head">
        <h1 id="bid-chat-title">{title}</h1>
        <div className="bid-chat__meta">
          {waiting && secondsLeft != null && (
            <p>
              {expired ? (
                'Tarjousaika päättyi'
              ) : (
                <>
                  Tarjous <strong>{clock(secondsLeft)}</strong>
                </>
              )}
            </p>
          )}
          {details && (
            <button type="button" aria-haspopup="dialog" onClick={() => setDetailsOpen(true)}>
              Tilauksen tiedot
            </button>
          )}
        </div>
      </header>
      {extra}

      <div className="bid-chat__log" ref={logRef} role="log" aria-live="polite">
        {order && <Message from="bot">Moi! Maksusi on varattu. Kuljettajat voivat nyt tehdä tarjouksia.</Message>}
        {log.items.map((item, index) => (
          <Message key={index} from={item.from ?? 'courier'} bid={item.bid} onProfile={setProfileBid}>
            {item.text}
          </Message>
        ))}

        {choice && (
          <>
            <Message from="me">
              {choice.bid ? `Hyväksyn: ${choice.bid.courier_name} ${formatPrice(choice.bid.price_cents)}` : `Tarjoan ${formatPrice(choice.cents)}`}
            </Message>
            <Message from="bot">
              {choice.bid
                ? `Oletko varma? ${choice.bid.courier_name} tuo ruoan hintaan ${formatPrice(choice.bid.price_cents)}.`
                : `Oletko varma? Ensimmäinen kuljettaja, joka hyväksyy hinnan ${formatPrice(choice.cents)}, valitaan heti.`}
            </Message>
          </>
        )}

        {notice && <Message from="bot">{notice}</Message>}

        {(!order || (open && offeredBids.length === 0 && !choice)) && (
          <Message from="bot" typing>
            <span className="visually-hidden">{loaded ? 'Odotetaan tarjouksia' : 'Ladataan'}</span>
            <i />
            <i />
            <i />
          </Message>
        )}

        {expired && <Message from="bot">Tarjousaika päättyi, eikä kuljettajaa ehditty valita. Tilauksesta ei veloiteta mitään.</Message>}

        {status === 'cancelled' && (
          <Message from="bot">
            {order.cancel_reason === 'customer_cancelled'
              ? 'Peruit tilauksen ennen kuin kuljetuksesta sovittiin.'
              : 'Kuljetuksesta ei ehditty sopia ajoissa.'}{' '}
            Tilauksesta ei veloiteta mitään.
          </Message>
        )}

        {order && !waiting && status !== 'cancelled' && (
          <>
            <Message from="bot">
              Vahvistettu!{' '}
              {acceptedBid ? `${acceptedBid.courier_name} tuo ruoan` : 'Kuljettaja tuo ruoan'}
              {agreedCents != null ? ` hintaan ${formatPrice(agreedCents)}` : ''}.
            </Message>
            {status === 'pending' && <Message from="bot">Odota vielä, että ravintola vahvistaa tilauksen.</Message>}
          </>
        )}

        {open && !choice && (
          <div className="bid-chat__options">
            {offeredBids.map((bid) => (
              <button type="button" key={bid.id} className="is-accept" disabled={busy} onClick={() => choose({ bid })}>
                Hyväksy {bid.courier_name} {formatPrice(bid.price_cents)}
              </button>
            ))}
            {offer == null &&
              QUICK_OFFERS.filter((cents) => cents < cheapest).map((cents) => (
                <button type="button" key={cents} disabled={busy} onClick={() => choose({ cents })}>
                  Tarjoa {formatPrice(cents)}
                </button>
              ))}
            <button type="button" className="is-own" disabled={busy} onClick={() => inputRef.current?.focus()}>
              Kirjoita oma hinta
            </button>
            {offer != null && (
              <button type="button" disabled={busy} onClick={() => run(() => setDeliveryOffer(orderId, null))}>
                Poista oma tarjous
              </button>
            )}
          </div>
        )}
      </div>

      {choice ? (
        <div className="bid-chat__end">
          <p className="bid-chat__sum">
            <span>{choice.bid ? `Kuljetus, ${choice.bid.courier_name}` : 'Oma tarjouksesi'}</span>
            <strong>{formatPrice(choice.bid ? choice.bid.price_cents : choice.cents)}</strong>
          </p>
          <button
            type="button"
            className="bid-chat__cta"
            disabled={busy}
            onClick={() => run(() => (choice.bid ? acceptBid(choice.bid.id) : setDeliveryOffer(orderId, choice.cents)))}
          >
            {busy ? 'Hetki…' : choice.bid ? 'Kyllä, vahvista' : 'Kyllä, lähetä tarjous'}
          </button>
          <button type="button" className="bid-chat__back" disabled={busy} onClick={() => setPending(null)}>
            Takaisin
          </button>
        </div>
      ) : open ? (
        <form className="bid-chat__form" onSubmit={submit}>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(cleanPriceInput(e.target.value))}
            inputMode="decimal"
            enterKeyHint="send"
            autoComplete="off"
            placeholder="Kirjoita oma hinta, esim. 3 €"
            aria-label="Oma hinta euroina"
          />
          <button type="submit" aria-label="Lähetä tarjous" disabled={busy || !draft}>
            <ArrowUp size={20} strokeWidth={2.4} aria-hidden="true" />
          </button>
        </form>
      ) : (
        order && doneAction && <div className="bid-chat__end">{doneAction}</div>
      )}

      {detailsOpen && details && (
        <OrderDetailsSheet
          order={details}
          deliveryCents={order && !waiting && status !== 'cancelled' ? agreedCents : null}
          onClose={() => setDetailsOpen(false)}
        />
      )}

      {profileBid && (
        <CourierProfileSheet
          bid={profileBid}
          distance={formatKm(profileBid.distance_km)}
          disabled={busy || !open || !liveBid}
          onAccept={(bid) => choose({ bid })}
          onClose={() => setProfileBid(null)}
        />
      )}
    </section>
  )
}
