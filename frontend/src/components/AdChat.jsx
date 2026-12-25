import { useEffect, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, Star, UserRound } from 'lucide-react'
import { DELIVERY_BID } from '../lib/deliveryTime.js'

// Mainoksen kokeiltava esimerkkikeskustelu (käyttäjä 25.12.2026): Bidrop-botti
// aloittaa, kuljettajat tarjoavat ja asiakas hyväksyy tai tarjoaa itse. Joka
// viestissä on lähettäjän kuva ja nimi. Kuljettajat ovat kuvitteellisia.
// Kaikki tapahtuu selaimessa: mitään ei lähetetä eikä tilata, ja otsikossa
// lukee "Esimerkki". Haarukka on sama kuin oikeissa tarjouksissa.
// Tasaeurot lyhyesti ("2 €") ja sitova väli, ettei €-merkki putoa omalle riville.
const price = (cents) => `${(cents / 100).toFixed(cents % 100 ? 2 : 0).replace('.', ',')}\u00a0€`
const FIRST_ASK = 390
const LOWEST = 250
const REPLY_MS = 900
// Esimerkin oma aikaraja (käyttäjä 25.12.2026). Koskee vain tätä keskustelua;
// oikea sopimisaika on DELIVERY_BID.biddingMinutes.
const TIME_LIMIT_MS = 5 * 60 * 1000

const clock = (ms) => {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

const SENDERS = {
  bot: { name: 'Bidrop-botti', photo: '/bidrop-app-icon.png' },
  elias: { name: 'Elias', photo: '/demo-couriers/ville.jpg', rating: '4,9', reviews: 128, vehicle: 'Pyörä', deliveries: 412 },
  sara: { name: 'Sara', photo: '/demo-couriers/sara.jpg', rating: '4,8', reviews: 96, vehicle: 'Auto', deliveries: 268 },
  me: { name: 'Sinä' },
}

const FIRST_MESSAGES = [
  { from: 'bot', text: 'Moi! Ruokasi on maksettu. Kuljettajat tekevät nyt tarjouksia.' },
  { from: 'elias', text: `Moi! Tuon ruoan hintaan ${price(FIRST_ASK)}.` },
]

const toTen = (cents) => Math.round(cents / 10) * 10

// Kenttään jää vain hinta: numerot, yksi pilkku ja enintään kaksi desimaalia.
function cleanPrice(text) {
  const [whole, ...rest] = text.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',')
  const euros = whole.slice(0, 2)
  return rest.length && euros ? `${euros},${rest.join('').slice(0, 2)}` : euros
}

const parseCents = (text) => (text ? Math.round(Number(text.replace(',', '.')) * 100) : null)

// Kuljettajan vastaus: { price } = kaupat, { ask } = vastatarjous.
function answer(offer, ask) {
  if (offer >= ask) return { price: ask }
  if (offer >= LOWEST) return { price: offer }
  return { ask: Math.max(LOWEST, toTen((ask + offer) / 2)) }
}

// Valmiit vastaukset: ensin 2 € ja 3 €, vastatarjouksen jälkeen väliin jäävä hinta.
function quickOffers(ask, lastOffer) {
  if (lastOffer == null) return [200, 300].filter((cents) => cents < ask)
  const middle = toTen((ask + lastOffer) / 2)
  return middle > lastOffer && middle < ask ? [middle] : []
}

function Message({ from, children, typing = false, onProfile }) {
  const { name, photo, rating } = SENDERS[from]
  const avatar = photo ? <img src={photo} alt="" /> : <UserRound size={18} strokeWidth={2.2} />
  return (
    <div className={`ad-chat__row ad-chat__row--${from === 'me' ? 'me' : 'them'}`}>
      {rating ? (
        <button type="button" className="ad-chat__avatar" aria-label={`Katso profiili: ${name}`} onClick={() => onProfile(from)}>
          {avatar}
        </button>
      ) : (
        <span className="ad-chat__avatar" aria-hidden="true">
          {avatar}
        </span>
      )}
      <div className="ad-chat__content">
        {rating ? (
          <button type="button" className="ad-chat__name ad-chat__name--link" onClick={() => onProfile(from)}>
            {name}
            <Star size={12} fill="currentColor" strokeWidth={0} aria-hidden="true" />
            {rating}
            <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : (
          <span className="ad-chat__name">{name}</span>
        )}
        <p className={`ad-chat__msg${typing ? ' ad-chat__typing' : ''}`}>{children}</p>
      </div>
    </div>
  )
}

// Kuljettajan esimerkkiprofiili chatin alareunassa.
function Profile({ courier, ask, onAccept, onClose }) {
  const { name, photo, rating, reviews, vehicle, deliveries } = SENDERS[courier]
  return (
    <div className="ad-chat__end ad-profile" role="group" aria-label={`Profiili: ${name}`}>
      <div className="ad-profile__top">
        <img src={photo} alt="" />
        <div>
          <strong>{name}</strong>
          <span>Esimerkkiprofiili</span>
        </div>
      </div>
      <dl>
        <div>
          <dt>Arvosana</dt>
          <dd>
            {rating} ({reviews})
          </dd>
        </div>
        <div>
          <dt>Toimituksia</dt>
          <dd>{deliveries}</dd>
        </div>
        <div>
          <dt>Kulkee</dt>
          <dd>{vehicle}</dd>
        </div>
      </dl>
      {onAccept && (
        <button type="button" className="ad-full__cta" onClick={onAccept}>
          Hyväksy {price(ask)}
        </button>
      )}
      <button type="button" className="ad-chat__again" onClick={onClose}>
        Takaisin
      </button>
    </div>
  )
}

function AdChat({ onBrowse }) {
  const [messages, setMessages] = useState(FIRST_MESSAGES)
  // Jokaisen kuljettajan viimeisin hinta: kaikki voi hyväksyä, ei vain halvinta.
  const [asks, setAsks] = useState({ elias: FIRST_ASK })
  const [lastOffer, setLastOffer] = useState(null)
  // Kuljettaja, jonka kanssa hinnasta neuvotellaan.
  const [courier, setCourier] = useState('elias')
  const [profile, setProfile] = useState(null)
  // Kuka kirjoittaa parhaillaan, tai null.
  const [typing, setTyping] = useState(null)
  const [deal, setDeal] = useState(false)
  // Sovittu { who, cents, undo }, joka odottaa vahvistusta, tai null. undo =
  // montako viimeistä viestiä poistuu, jos asiakas ei vahvista.
  const [pending, setPending] = useState(null)
  const [expired, setExpired] = useState(false)
  const [endsAt, setEndsAt] = useState(() => Date.now() + TIME_LIMIT_MS)
  const [left, setLeft] = useState(TIME_LIMIT_MS)
  const [draft, setDraft] = useState('')
  const over = deal || expired
  const ask = asks[courier]
  const logRef = useRef(null)
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, typing, over, pending, profile])

  // Kesken oleva vastaus ehtii loppuun, vaikka aika täyttyisi sen aikana.
  useEffect(() => {
    if (over) return undefined
    const tick = () => {
      const ms = Math.max(0, endsAt - Date.now())
      setLeft(ms)
      if (ms > 0 || typing) return
      setExpired(true)
      setPending(null)
      setProfile(null)
      const undo = pending?.undo ?? 0
      setMessages((list) => [...list.slice(0, list.length - undo), { from: 'bot', text: 'Tarjous päättyi. Kokeile uudelleen.' }])
    }
    const interval = setInterval(tick, 250)
    return () => clearInterval(interval)
  }, [endsAt, over, typing, pending])

  // Vastaukset tulevat yksi kerrallaan, kuten oikeassa keskustelussa.
  function send(text, replies, after) {
    setDraft('')
    setProfile(null)
    setMessages((list) => [...list, { from: 'me', text }])
    const next = (index) => {
      setTyping(replies[index].from)
      timerRef.current = setTimeout(() => {
        setMessages((list) => [...list, replies[index]])
        if (index + 1 < replies.length) {
          next(index + 1)
          return
        }
        setTyping(null)
        after?.()
      }, REPLY_MS)
    }
    next(0)
  }

  // Hinta sovittu: vielä "Oletko varma?" (kortti on varattu jo kassalla). Oma tarjous odottaa ensin
  // kuljettajan vastausta, kuljettajan oman hinnan voi vahvistaa suoraan.
  function agree(text, who, cents, needsReply = false) {
    const confirm = { from: 'bot', text: `Oletko varma? ${SENDERS[who].name} tuo ruoan hintaan ${price(cents)}.` }
    send(text, needsReply ? [{ from: who, text: `${price(cents)} sopii!` }, confirm] : [confirm], () => {
      // Kuljettajan hyväksymä oma tarjous on siitä lähtien hänen hintansa.
      setAsks((list) => ({ ...list, [who]: cents }))
      setPending({ who, cents, undo: needsReply ? 1 : 2 })
    })
  }

  function cancelDeal() {
    setMessages((list) => list.slice(0, -pending.undo))
    setPending(null)
  }

  function confirmDeal() {
    setPending(null)
    send(
      'Kyllä, olen varma',
      [
        { from: 'bot', text: `Vahvistettu! Toimituksen hinta on ${price(pending.cents)}.` },
        { from: pending.who, text: 'Kiitos! Haen ruoan, kun se on valmis.' },
        { from: 'bot', text: 'Odota vielä, että ravintola vahvistaa tilauksen.' },
      ],
      () => setDeal(true),
    )
  }

  function offer(cents) {
    const text = `Tarjoan ${price(cents)}`
    if (cents < DELIVERY_BID.minCents || cents > DELIVERY_BID.maxCents) {
      const range = `${price(DELIVERY_BID.minCents)} – ${price(DELIVERY_BID.maxCents)}`
      send(text, [{ from: 'bot', text: `Toimituksen hinta voi olla ${range}. Kokeile uudelleen.` }])
      return
    }
    const result = answer(cents, ask)
    if (result.price) {
      agree(text, courier, result.price, true)
      return
    }
    // Toinen kuljettaja tulee mukaan ensimmäisen vastatarjouksen jälkeen.
    if (courier === 'elias') {
      const saraAsk = Math.max(LOWEST, result.ask - 20)
      send(
        text,
        [
          { from: 'elias', text: `Vähän liian vähän. ${price(result.ask)} käy minulle.` },
          { from: 'sara', text: `Moi! Minä tuon sen hintaan ${price(saraAsk)}.` },
        ],
        () => {
          setCourier('sara')
          setAsks({ elias: result.ask, sara: saraAsk })
          setLastOffer(cents)
        },
      )
      return
    }
    const reply = result.ask === ask ? `En pääse alle ${price(ask)}. Käykö se?` : `${price(result.ask)} käy minulle.`
    send(text, [{ from: courier, text: reply }], () => {
      setAsks((list) => ({ ...list, [courier]: result.ask }))
      setLastOffer(cents)
    })
  }

  function submit(e) {
    e.preventDefault()
    const cents = parseCents(draft)
    if (!typing && cents != null) offer(cents)
  }

  function restart() {
    setMessages(FIRST_MESSAGES)
    setAsks({ elias: FIRST_ASK })
    setProfile(null)
    setCourier('elias')
    setLastOffer(null)
    setDeal(false)
    setPending(null)
    setExpired(false)
    setLeft(TIME_LIMIT_MS)
    setEndsAt(Date.now() + TIME_LIMIT_MS)
  }

  return (
    <div className="ad-chat">
      <p className="ad-chat__head">
        Esimerkkikeskustelu
        {!over && (
          <span>
            Tarjous <strong>{clock(left)}</strong>
          </span>
        )}
      </p>
      <div className="ad-chat__log" ref={logRef} role="log" aria-live="polite">
        {messages.map((message, index) => (
          <Message key={index} from={message.from} onProfile={setProfile}>
            {message.text}
          </Message>
        ))}
        {typing && (
          <Message from={typing} typing onProfile={setProfile}>
            <i />
            <i />
            <i />
          </Message>
        )}
        {!over && !typing && pending == null && !profile && (
          <div className="ad-chat__options">
            {Object.entries(asks).map(([who, cents]) => (
              <button type="button" key={who} onClick={() => agree(`Hyväksyn: ${SENDERS[who].name} ${price(cents)}`, who, cents)}>
                Hyväksy {SENDERS[who].name} {price(cents)}
              </button>
            ))}
            {quickOffers(ask, lastOffer).map((cents) => (
              <button type="button" key={cents} onClick={() => offer(cents)}>
                Tarjoa {price(cents)}
              </button>
            ))}
            <button type="button" onClick={() => inputRef.current?.focus()}>
              Kirjoita oma hinta
            </button>
          </div>
        )}
      </div>

      {profile ? (
        <Profile
          courier={profile}
          ask={asks[profile]}
          onAccept={
            over || typing || pending || !asks[profile]
              ? null
              : () => agree(`Hyväksyn: ${SENDERS[profile].name} ${price(asks[profile])}`, profile, asks[profile])
          }
          onClose={() => setProfile(null)}
        />
      ) : over ? (
        <div className="ad-chat__end">
          <button type="button" className="ad-full__cta" onClick={onBrowse}>
            Selaa ravintoloita
          </button>
          <button type="button" className="ad-chat__again" onClick={restart}>
            Kokeile uudelleen
          </button>
        </div>
      ) : pending != null ? (
        <div className="ad-chat__end">
          <p className="ad-chat__sum">
            <span>Toimitus, {SENDERS[pending.who].name}</span>
            <strong>{price(pending.cents)}</strong>
          </p>
          <button type="button" className="ad-full__cta" onClick={confirmDeal}>
            Kyllä, vahvista
          </button>
          <button type="button" className="ad-chat__again" onClick={cancelDeal}>
            Takaisin
          </button>
        </div>
      ) : (
          <form className="ad-chat__form" onSubmit={submit}>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(cleanPrice(e.target.value))}
              inputMode="decimal"
              enterKeyHint="send"
              autoComplete="off"
              placeholder="Kirjoita oma hinta, esim. 2 €"
              aria-label="Oma hinta euroina"
            />
            <button type="submit" aria-label="Lähetä tarjous" disabled={typing || !draft}>
              <ArrowUp size={20} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </form>
      )}
    </div>
  )
}

export default AdChat
