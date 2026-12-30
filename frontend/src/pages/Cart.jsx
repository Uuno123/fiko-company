import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { listPageHref } from '../lib/listPage.js'
import { allFillerRestaurants } from '../lib/categories.js'
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  DoorClosed,
  Footprints,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Store,
  Tag,
  Trash2,
  Truck,
  User,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react'
import { CardCvcElement, CardExpiryElement, CardNumberElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js'
import AccountMenu from '../components/AccountMenu.jsx'
import DelivoLogo from '../components/DelivoLogo.jsx'
import CategoryPills from '../components/CategoryPills.jsx'
import MainHeader from '../components/MainHeader.jsx'
import BottomNav from '../components/BottomNav.jsx'
import { HRow, ItemResultCard } from '../components/SearchSuggest.jsx'
import { FeedCard, PickupContext } from '../components/HomeFeed.jsx'
import { estimatedArrivalAt } from '../lib/orderStatus.js'
import AddressPickerModal from '../components/AddressPickerModal.jsx'
import DeliveryAddressForm from '../components/DeliveryAddressForm.jsx'
import PhoneCheckout from '../components/PhoneCheckout.jsx'
import PhoneCardPayment from '../components/PhoneCardPayment.jsx'
import CourierOffers from '../components/CourierOffers.jsx'
import PaySuccessOverlay, { PAY_DONE_MS } from '../components/PaySuccessOverlay.jsx'
import DeliveryRouteMap from '../components/DeliveryRouteMap.jsx'
import '../components/OrderTrackingModal.css'
import { geocodeAddress, haversineKm } from '../lib/geocode.js'
import { getDeliveryAddress } from '../lib/deliveryAddress.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import { DELIVERY_PRICE_RANGE, PREMIUM_FEE_CENTS, serviceFeeFor } from '../lib/delivery.js'
import { restaurantThumb } from '../lib/brandLogos.js'
import { useCart } from '../lib/CartContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { supabase } from '../lib/supabaseClient.js'
import { getRestaurantById, getRestaurants, createPaymentIntent } from '../lib/api.js'
import { hasActiveOrderAt } from '../lib/activeOrders.js'
import { stripePromise } from '../lib/stripeClient.js'
import {
  formatDisplayAddress,
  formatPrice,
  internationalPhone,
  joinAddress,
  nationalPhone,
  splitAddress,
  headerName,
} from '../lib/format.js'
import { addressTypeLabel, hasSavedAddress, savedApartmentParts, savedCourierNotes } from '../lib/customerAddress.js'
import './RegisterAddress.css'
import { getOrderMode, saveOrderMode } from '../lib/orderMode.js'
import './Cart.css'

// Stripen korttikentät (kukin oma iframe) saavat saman tekstityylin kuin muut kentät.
const STRIPE_FONTS = [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap' }]
const STRIPE_FIELD_STYLE = {
  base: {
    color: '#111111',
    fontFamily: 'Manrope, system-ui, sans-serif',
    // Sama koko kuin nimikentässä. Isompana kortin viimeinen numero leikkautui
    // selaimen puhelinesikatselussa (piirtää kentästä enintään 170 px).
    fontSize: '16px',
    fontWeight: '600',
    '::placeholder': { color: '#a3a5a0', fontWeight: '400' },
  },
  invalid: { color: '#b42318', iconColor: '#b42318' },
}

// Kotiinkuljetuksessa ei ole kiinteää maksua: kuljettajat tarjoavat hinnan
// (DELIVERY_PRICE_RANGE) tilauksen jälkeen ja asiakas valitsee (migraatio 0058).
// Vanha puhelimen kassapalkki; takaisin: true.
const SHOW_CART_TOPBAR = false
// Premium-kuljetus pois käytöstä (käyttäjän pyyntö 10.12.2026); takaisin: true.
const SHOW_PREMIUM = false

const PROMO_CODES = {
  BIDROP10: { type: 'percent', value: 10, label: '10 % alennus' },
  // Sama kuin backendin payments.js: 40 % ensimmäisestä tilauksesta, enint. 10 €.
  TERVETULOA: { type: 'percent', value: 40, maxDiscountCents: 1000, firstOrderOnly: true, label: '40 % alennus (enint. 10 €)' },
  // Sama koodi mainostetaan ravintolakorttien merkissä (RestaurantCard) ja
  // etusivun mainoskarusellissa - maxDiscountCents ja minSubtotalCents pitävät
  // sen totena: alennus ei koskaan ole yli 7 € eikä koodi toimi ellei tilaus
  // ole vähintään 50 €. Sama katto ja raja on toistettava backendin
  // payments.js:ssä, joka laskee lopullisen summan.
  SUURTILAUS: {
    type: 'percent',
    value: 30,
    maxDiscountCents: 700,
    minSubtotalCents: 5000,
    label: '30 % alennus (enint. 7 €)',
  },
  // Etusivun noutobannerin tarjous. pickupOnly: alennus vain noutotilauksiin -
  // jos asiakas vaihtaa kotiinkuljetukseen, alennus ei ole voimassa. Sama
  // ehto backendin payments.js:ssä.
  NOUTO15: {
    type: 'percent',
    value: 15,
    maxDiscountCents: 500,
    pickupOnly: true,
    label: '15 % noutoalennus (enint. 5 €)',
  },
}

// Sama osoite kirjoitusasusta riippumatta (kassan osoite vs. profiilin osoite).
function sameAddress(a, b) {
  const normalize = (value) => (formatDisplayAddress(value) || '').trim().toLowerCase()
  return Boolean(a && b) && normalize(a) === normalize(b)
}

// Sama ehto kuin validateDetails-funktiossa: talon numero, 5-numeroinen
// postinumero ja kaupunki. Osoitteen erilliset kentät näytetään vain kun tämä
// ei täyty (käyttäjä: kassassa liikaa asioita).
function addressPartsComplete({ street = '', postalCode = '', city = '' }) {
  return /\d/.test(street) && /^\d{5}$/.test(postalCode.trim()) && Boolean(city.trim())
}

function groupCount(group) {
  return group.lines.reduce((sum, line) => sum + line.quantity, 0)
}

function lineUnitPriceCents(line) {
  return line.unitPriceCents ?? line.item.price_cents
}

function groupTotalCents(group) {
  return group.lines.reduce((sum, line) => sum + line.quantity * lineUnitPriceCents(line), 0)
}

function GooglePayIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M19.6 10.23c0-.68-.06-1.34-.17-1.98H10v3.74h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.98-4.33 2.98-7.28Z"
      />
      <path
        fill="#34A853"
        d="M10 20c2.7 0 4.96-.9 6.62-2.44l-3.24-2.5c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.75-5.59-4.12H1.06v2.59A10 10 0 0 0 10 20Z"
      />
      <path fill="#FBBC05" d="M4.41 11.9a6 6 0 0 1 0-3.8V5.51H1.06a10 10 0 0 0 0 8.98l3.35-2.6Z" />
      <path
        fill="#EA4335"
        d="M10 3.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 10 0 10 10 0 0 0 1.06 5.51l3.35 2.6C5.2 5.74 7.4 3.98 10 3.98Z"
      />
    </svg>
  )
}

function ApplePayIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M13.85 3.02c-.66.78-1.72 1.4-2.77 1.31-.13-1.05.38-2.16 1-2.85C12.75.68 13.9.1 14.83.07c.11 1.09-.32 2.17-.98 2.95ZM14.82 4.55c-1.53-.09-2.83.87-3.56.87-.74 0-1.85-.82-3.05-.8-1.57.02-3.02.91-3.83 2.32-1.64 2.84-.42 7.03 1.17 9.33.78 1.13 1.71 2.39 2.94 2.34 1.17-.05 1.62-.76 3.04-.76 1.42 0 1.83.76 3.06.74 1.27-.02 2.07-1.14 2.85-2.28.9-1.3 1.27-2.57 1.29-2.63-.03-.01-2.47-.95-2.5-3.76-.02-2.35 1.92-3.47 2.01-3.53-1.1-1.62-2.81-1.8-3.42-1.84Z" />
    </svg>
  )
}

function VisaBadge() {
  return <span className="quick-pay__visa">VISA</span>
}

// TILAPÄINEN - katso kommentti placeOrderWithSimulatedPayment:n kohdalla Cart()-
// komponentissa. Yksi rivi kerrallaan valittavissa, ei kolme rinnakkaista nappia.
const QUICK_PAY_METHODS = [
  { key: 'google', icon: <GooglePayIcon />, label: 'Google Pay' },
  { key: 'apple', icon: <ApplePayIcon />, label: 'Apple Pay' },
  { key: 'visa', icon: <VisaBadge />, label: 'Maksukortti' },
]

// Maksutapalista (10.12.2026): kortti ensin, logot oikealla.
function MastercardMark() {
  return (
    <svg className="paylist__mc" viewBox="0 0 32 20" aria-hidden="true">
      <circle cx="12" cy="10" r="8" fill="#eb001b" />
      <circle cx="20" cy="10" r="8" fill="#f79e1b" />
      <path d="M16 3.6a8 8 0 0 1 0 12.8 8 8 0 0 1 0-12.8Z" fill="#ff5f00" />
    </svg>
  )
}

const PAY_LIST = [
  {
    key: 'visa',
    label: 'Maksukortti',
    note: 'Visa, Mastercard ja muut pankkikortit',
    logos: (
      <>
        <VisaBadge />
        <MastercardMark />
      </>
    ),
  },
  { key: 'apple', label: 'Apple Pay', note: 'Vahvista Face ID:llä tai Touch ID:llä', logos: <ApplePayIcon /> },
  { key: 'google', label: 'Google Pay', note: 'Maksa Google-tilisi kortilla', logos: <GooglePayIcon /> },
]

// Noudon kellonajat (käyttäjän pyyntö 10.12.2026): 15 minuutin välein
// aikaisimmasta valmistumisajasta neljä tuntia eteenpäin, enintään klo 23.45.
function pickupSlots(minMinutes) {
  const start = new Date(Date.now() + minMinutes * 60_000)
  start.setSeconds(0, 0)
  start.setMinutes(Math.ceil(start.getMinutes() / 5) * 5)
  const today = new Date().getDate()
  const slots = []
  for (let t = new Date(start); t.getDate() === today; t = new Date(t.getTime() + 5 * 60_000)) {
    slots.push(`${String(t.getHours()).padStart(2, '0')}.${String(t.getMinutes()).padStart(2, '0')}`)
  }
  return slots
}

// Rullavalitsimen sarake (käyttäjä 10.12.2026: "scrollaat ensin tunnin ja sitten
// minuutit"). Scroll-snap; keskimmäinen rivi on valittu.
const WHEEL_ROW = 40
function WheelColumn({ values, value, onChange, label }) {
  const ref = useRef(null)
  const timer = useRef(null)
  const index = Math.max(0, values.indexOf(value))
  useEffect(() => {
    const el = ref.current
    if (el && Math.round(el.scrollTop / WHEEL_ROW) !== index) el.scrollTop = index * WHEEL_ROW
  }, [index, values])
  const onScroll = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const el = ref.current
      if (!el) return
      const i = Math.min(values.length - 1, Math.max(0, Math.round(el.scrollTop / WHEEL_ROW)))
      if (values[i] !== value) onChange(values[i])
    }, 90)
  }
  return (
    <div className="wheel__col" ref={ref} onScroll={onScroll} role="listbox" aria-label={label} tabIndex={0}>
      {values.map((v, i) => (
        <button
          type="button"
          key={v}
          role="option"
          aria-selected={i === index}
          className={`wheel__item${i === index ? ' is-selected' : ''}`}
          onClick={() => {
            ref.current?.scrollTo({ top: i * WHEEL_ROW, behavior: 'smooth' })
            onChange(v)
          }}
        >
          {v}
        </button>
      ))}
    </div>
  )
}

function PickupWheel({ slots, value, onChange }) {
  const [h, m] = value.split('.')
  const hours = [...new Set(slots.map((x) => x.split('.')[0]))]
  const minutes = slots.filter((x) => x.startsWith(`${h}.`)).map((x) => x.split('.')[1])
  const setHour = (nh) => {
    const opts = slots.filter((x) => x.startsWith(`${nh}.`)).map((x) => x.split('.')[1])
    onChange(`${nh}.${opts.includes(m) ? m : opts[0]}`)
  }
  return (
    <div className="wheel" aria-label="Noutoaika">
      <WheelColumn values={hours} value={h} onChange={setHour} label="Tunti" />
      <span className="wheel__sep" aria-hidden="true">:</span>
      <WheelColumn values={minutes} value={m} onChange={(nm) => onChange(`${h}.${nm}`)} label="Minuutit" />
    </div>
  )
}

// "18.30" -> Date tänään.
function slotToDate(slot) {
  const [h, m] = slot.split(/[.:]/).map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d
}

// Alennuskoodi linkin takana (käyttäjä: kassassa liikaa asioita) - kenttä
// aukeaa vasta "Lisää alennuskoodi" -painalluksesta.
function PromoCode({ promo, promoApplies, promoInput, setPromoInput, promoError, onApply, onRemove }) {
  const [open, setOpen] = useState(false)
  // Sulkemisanimaatio ennen kuin kenttä vaihtuu takaisin linkiksi (10.11.2026).
  const [closing, setClosing] = useState(false)

  function close() {
    setClosing(true)
    setTimeout(() => {
      setPromoInput('')
      setOpen(false)
      setClosing(false)
    }, 180)
  }

  if (!promo && !open) {
    return (
      <button type="button" className="promo-code__toggle" onClick={() => setOpen(true)}>
        Lisää alennuskoodi
      </button>
    )
  }

  return (
    <div className={`promo-code${closing ? ' is-closing' : ''}`}>
      {promo ? (
        <div className="promo-code__applied">
          <span>
            🏷️ <strong>{promo.code}</strong> · {promoApplies ? promo.label : 'voimassa vain noudossa'}
          </span>
          <button type="button" onClick={onRemove}>
            Poista
          </button>
        </div>
      ) : (
        // Ei <form> - tämä renderöityy toimituslomakkeen (payment-form) sisällä,
        // ja sisäkkäiset <form>-elementit eivät ole validia HTML:ää (selain
        // sekoaa kumpi lomake submitoituu). Enter-näppäin toimii silti input-kentän
        // omalla onKeyDown:lla.
        <div className="promo-code__form">
          <input
            type="text"
            placeholder="Alennuskoodi"
            aria-label="Alennuskoodi"
            autoFocus={!promo}
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onApply(e)
              }
            }}
          />
          <button type="button" onClick={onApply}>
            Käytä
          </button>
          {/* Sulkunappi piilottaa kentän takaisin linkiksi (käyttäjän pyyntö 10.11.2026). */}
          <button
            type="button"
            className="promo-code__close"
            aria-label="Sulje alennuskoodi"
            onClick={close}
          >
            <X size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
      {promoError && <span className="promo-code__error">{promoError}</span>}
    </div>
  )
}

// Kortti on hyväksytty: varattu (capture_method = manual, veloitus kun ravintola
// hyväksyy - backend/src/settlement.js) tai jo veloitettu.
const AUTHORIZED_STATUSES = ['requires_capture', 'succeeded']

// Korttilomake (uusittu 26.12.2026): omat kentät Stripen valmiin lomakkeen
// sijaan, koska sen Link-osio rikkoi asettelun puhelimella. Kentät ovat Stripen
// iframeja, joten korttitiedot eivät kulje Bidropin kautta. Maksunappi on
// sivun palkissa ja lähettää tämän lomakkeen (form={CARD_FORM_ID}).
const CARD_FORM_ID = 'card-form'
// Omat lyhyet virhetekstit Stripen konekäännösten tilalle.
const CARD_FIELD_ERRORS = { number: 'Tarkista kortin numero', expiry: 'Tarkista voimassaolo', cvc: 'Tarkista turvakoodi' }

function StripeCardSection({ clientSecret, cardName, setCardName, customerEmail, disabled, processing, setProcessing, onSuccess, onError }) {
  const stripe = useStripe()
  const elements = useElements()
  // Vain paikallinen esikatselu: selaimen puhelinnäkymä (DevTools) piirtää toisen
  // sivuston iframesta vain 1/pikselisuhde-osan. Kentät tehdään siellä vastaavasti
  // isommiksi ja ylimenevä osa rajataan pois (Cart.css, .card-form--preview).
  // Oikeissa puhelimissa vikaa ei ole, joten julkaistussa versiossa arvo on 1.
  const previewScale = import.meta.env.DEV ? Math.ceil(window.devicePixelRatio || 1) : 1
  const [nameError, setNameError] = useState('')
  const [cardErrors, setCardErrors] = useState({})
  const onCardChange = (field, next) => (e) => {
    setCardErrors((errors) => ({ ...errors, [field]: e.error ? CARD_FIELD_ERRORS[field] : '' }))
    // Valmis kenttä siirtää kohdistuksen seuraavaan.
    if (e.complete && next) elements?.getElement(next)?.focus()
  }
  // Tuplapainallus ehti ennen kuin processing-tila piirtyi: toinen vahvistus
  // samaan jo varattuun maksuun palautti Stripen virheen, vaikka kortti oli
  // hyväksytty. Lukko estää toisen vahvistuksen heti.
  const submittingRef = useRef(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!stripe || !elements || disabled || processing || submittingRef.current) return
    if (cardName.trim().length < 2) {
      setNameError('Anna kortinhaltijan nimi')
      return
    }
    setNameError('')
    submittingRef.current = true
    setProcessing(true)

    // Jo hyväksytty maksu (esim. edellinen yritys onnistui, mutta vastaus jäi
    // saamatta): ei vahvisteta uudelleen, vaan jatketaan tilauksen tallennukseen.
    const before = await stripe.retrievePaymentIntent(clientSecret).catch(() => null)
    let paymentIntent = before?.paymentIntent
    let error = null
    if (!AUTHORIZED_STATUSES.includes(paymentIntent?.status)) {
      ;({ error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardNumberElement),
          billing_details: { name: cardName.trim(), email: customerEmail || undefined },
        },
      }))
    }

    // Virhe voi tulla, vaikka kortti hyväksyttiin (yhteys katkesi vastauksen
    // aikana): maksun todellinen tila tarkistetaan ennen virheilmoitusta.
    if (error) {
      console.warn('[delivo-frontend] Stripe-vahvistus:', error.type, error.code, error.message)
      const after = await stripe.retrievePaymentIntent(clientSecret).catch(() => null)
      if (AUTHORIZED_STATUSES.includes(after?.paymentIntent?.status)) {
        error = null
        paymentIntent = after.paymentIntent
      }
    }

    if (error) {
      submittingRef.current = false
      setProcessing(false)
      // Kentän virhe näkyy jo kentän alla, joten sitä ei toisteta sivun alussa.
      onError(error.type === 'validation_error' ? '' : error.message || 'Maksu epäonnistui. Yritä uudelleen.')
      return
    }

    if (AUTHORIZED_STATUSES.includes(paymentIntent?.status)) {
      await onSuccess()
      // Jos tilauksen tallennus epäonnistui, uusi painallus yrittää tallennusta
      // uudelleen (kortti on jo hyväksytty, sitä ei vahvisteta toiseen kertaan).
      submittingRef.current = false
    } else {
      submittingRef.current = false
      setProcessing(false)
      onError('Maksua ei voitu vahvistaa. Yritä uudelleen.')
    }
  }

  return (
    <form
      id={CARD_FORM_ID}
      className={`card-form${previewScale > 1 ? ' card-form--preview' : ''}`}
      style={previewScale > 1 ? { '--preview-scale': previewScale } : undefined}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="card-form__field">
        <label htmlFor="card-number">Kortin numero</label>
        <div className="card-form__input card-form__input--stripe">
          <CardNumberElement
            id="card-number"
            className="card-form__stripe"
            options={{
              style: STRIPE_FIELD_STYLE,
              // Esikatselussa ilman kuvaketta, jotta koko numero mahtuu piirtyvään osaan.
              showIcon: previewScale === 1,
              disableLink: true,
              disabled: processing,
            }}
            onChange={onCardChange('number', CardExpiryElement)}
          />
        </div>
        {cardErrors.number && <span className="card-form__error" role="alert">{cardErrors.number}</span>}
      </div>

      <div className="card-form__pair">
        <div className="card-form__field">
          <label htmlFor="card-expiry">Voimassa</label>
          <div className="card-form__input card-form__input--stripe">
            <CardExpiryElement
              id="card-expiry"
              className="card-form__stripe"
              options={{ style: STRIPE_FIELD_STYLE, disabled: processing }}
              onChange={onCardChange('expiry', CardCvcElement)}
            />
          </div>
          {cardErrors.expiry && <span className="card-form__error" role="alert">{cardErrors.expiry}</span>}
        </div>
        <div className="card-form__field">
          <label htmlFor="card-cvc">Turvakoodi</label>
          <div className="card-form__input card-form__input--stripe">
            <CardCvcElement
              id="card-cvc"
              className="card-form__stripe"
              options={{ style: STRIPE_FIELD_STYLE, placeholder: '123', disabled: processing }}
              onChange={onCardChange('cvc')}
            />
          </div>
          {cardErrors.cvc && <span className="card-form__error" role="alert">{cardErrors.cvc}</span>}
        </div>
      </div>

      <div className="card-form__field">
        <label htmlFor="card-name">Kortinhaltijan nimi</label>
        <input
          id="card-name"
          className="card-form__input"
          type="text"
          autoComplete="cc-name"
          placeholder="Etunimi Sukunimi"
          disabled={processing}
          value={cardName}
          onChange={(e) => {
            setCardName(e.target.value)
            setNameError('')
          }}
        />
        {nameError && <span className="card-form__error" role="alert">{nameError}</span>}
      </div>
    </form>
  )
}

// Tyhjä ostoskori (24.12.2026): vasempaan reunaan tasattu, kategoriat yhtenä
// rivinä kuten etusivulla, tuotteet laatikkoina kuten haussa (+ lisää koriin) ja
// alla suosittuja ravintoloita: ensimmäinen koko
// leveydellä, loput neliöinä. Esimerkkiravintolat täydentävät kuten etusivulla.
const EMPTY_CART_PICKS = 5

function EmptyCart() {
  const [picks, setPicks] = useState(null)
  const [items, setItems] = useState([])
  const catsRef = useRef(null)
  const pickupValue = useMemo(() => ({ pickup: getOrderMode() === 'pickup', origin: getDeliveryAddress() }), [])

  useEffect(() => {
    let cancelled = false
    getRestaurants()
      .catch(() => [])
      .then((data) => {
        if (cancelled) return
        // Auki olevat ensin, sitten arvion mukaan.
        const byOpenAndRating = (a, b) =>
          Number(b.is_open !== false) - Number(a.is_open !== false) || (b.rating ?? 0) - (a.rating ?? 0)
        const real = [...(data ?? [])].sort(byOpenAndRating)
        const names = real.map((r) => r.name?.toLowerCase() ?? '')
        const fillers = allFillerRestaurants()
          .filter((r) => r.image_url && !names.some((name) => name.startsWith(r.name.toLowerCase())))
          .sort(byOpenAndRating)
        setPicks([...real, ...fillers].slice(0, EMPTY_CART_PICKS))
        const openIds = real.filter((r) => r.is_open !== false).slice(0, 6).map((r) => r.id)
        if (openIds.length === 0) return
        supabase
          .from('menu_items')
          .select('id, name, price_cents, image_url, restaurant_id, restaurants(name)')
          .in('restaurant_id', openIds)
          .not('image_url', 'is', null)
          .limit(10)
          .then(({ data: rows }) => {
            if (!cancelled) setItems((rows ?? []).map((i) => ({ ...i, restaurant_name: i.restaurants?.name ?? '' })))
          })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="empty-cart" aria-labelledby="empty-cart-title">
      <h1 id="empty-cart-title" className="empty-cart__title">
        Ostoskori on tyhjä<span className="empty-cart__dot">.</span>
      </h1>
      <p className="empty-cart__lead">Mitä tekisi mieli tänään?</p>
      <CategoryPills watchRef={catsRef} />
      <nav className="empty-cart__cats" aria-label="Kategoriat" ref={catsRef}>
        {FLAT_CATEGORY_TILES.map((tile) => (
          <Link key={tile.label} to={tile.href} className="empty-cart__tile">
            <span className="empty-cart__art" aria-hidden="true">
              <picture>
                <source media="(max-width: 780px)" srcSet={tile.icon3d} />
                <img src={tile.icon} alt="" style={{ '--tile-scale': tile.scale ?? 1 }} />
              </picture>
            </span>
            <span className="empty-cart__label">{tile.label}</span>
          </Link>
        ))}
      </nav>
      {items.length > 0 && (
        <div className="empty-cart__items">
          <h2 className="empty-cart__subtitle">
            Lisää suoraan koriin<span className="empty-cart__dot">.</span>
          </h2>
          <HRow count={items.length}>
            {items.map((item) => (
              <ItemResultCard key={item.id} item={item} />
            ))}
          </HRow>
        </div>
      )}
      {picks?.length !== 0 && (
        <>
          <h2 className="empty-cart__subtitle">
            Suosittuja juuri nyt<span className="empty-cart__dot">.</span>
          </h2>
          <PickupContext.Provider value={pickupValue}>
            <div className="hf empty-cart__picks">
              {picks
                ? picks.map((r) => <FeedCard key={r.id} restaurant={r} />)
                : Array.from({ length: EMPTY_CART_PICKS }, (_, n) => <span key={n} className="empty-cart__skeleton" aria-hidden="true" />)}
            </div>
          </PickupContext.Provider>
        </>
      )}
      <Link to={listPageHref('Kaikki ravintolat', 'Kaikki ravintolat')} className="empty-cart__cta">
        Selaa ravintoloita
      </Link>
    </section>
  )
}

function Cart() {
  const cart = useCart()
  // Sama raja kuin Cart.css:n puhelinkassalla.
  const phoneCheckout = useIsMobile('(max-width: 780px)')
  const { session, customer, isAuthenticated, status: authStatus } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState('review')
  const [activeRestaurantId, setActiveRestaurantId] = useState(null)
  // Etusivulla valittu toimitusosoite (AddressGate) esitäytetään koordinaatteineen,
  // jolloin reittikartta näkyy heti eikä osoitetta tarvitse hakea uudelleen.
  const [savedAddress] = useState(getDeliveryAddress)
  const [delivery, setDelivery] = useState({
    method: getOrderMode(),
    name: '',
    phone: '',
    // address on kartalta valittu osoite, street/postalCode/city sen muokattavat osat
    // (esim. puuttuvan talon numeron voi lisätä) ja staircase/apartment porras ja asunto.
    // Tilauksen osoite kootaan osista: joinAddress(delivery).
    address: formatDisplayAddress(savedAddress?.full) ?? '',
    ...splitAddress(savedAddress?.full),
    staircase: '',
    apartment: '',
    lat: savedAddress?.lat ?? null,
    lng: savedAddress?.lng ?? null,
    // "Jätä ovelle" on oletuksena valittuna (käyttäjän pyyntö 30.10.2026).
    leaveAtDoor: true,
    notes: '',
  })
  // Kassan valinta muistetaan myös etusivun Toimitus/Nouto-napille (lib/orderMode.js).
  useEffect(() => {
    saveOrderMode(delivery.method)
  }, [delivery.method])
  const [addressModalOpen, setAddressModalOpen] = useState(false)
  const closeAddressModal = useCallback(() => setAddressModalOpen(false), [])
  // Asiakas on muuttanut osoitetta tai kuljettajan tietoja tässä kassassa -
  // profiilin tiedot eivät enää korvaa niitä.
  const addressTouched = useRef(false)
  // Katu/postinumero/kaupunki-kentät vain kun valitusta osoitteesta puuttuu
  // jotain. Kerran avattuna ne pysyvät auki, jottei kenttä katoa kesken
  // kirjoittamisen heti kun puuttuva numero on lisätty. Uusi osoite ikkunasta
  // päättää tilan uudelleen (onConfirm).
  const addressIncomplete =
    delivery.method === 'delivery' && Boolean(delivery.address) && !addressPartsComplete(delivery)
  const [addressFieldsOpen, setAddressFieldsOpen] = useState(addressIncomplete)
  useEffect(() => {
    if (addressIncomplete) setAddressFieldsOpen(true)
  }, [addressIncomplete])
  const [detailsErrors, setDetailsErrors] = useState({})
  const [cardName, setCardName] = useState('')
  const [payError, setPayError] = useState('')
  const [order, setOrder] = useState(null)
  const [restaurants, setRestaurants] = useState({})
  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState(null)
  const [promoError, setPromoError] = useState('')
  const [paymentIntent, setPaymentIntent] = useState(null)
  const [creatingIntent, setCreatingIntent] = useState(false)
  const [placingOrder, setPlacingOrder] = useState(false)
  // Pikamaksun animaatio: { phase: 'processing' | 'done', method, amountCents }.
  const [payAnim, setPayAnim] = useState(null)
  const [quickPayMethod, setQuickPayMethod] = useState('visa')
  const [payListOpen, setPayListOpen] = useState(false)
  const [promoOpen, setPromoOpen] = useState(false)
  // Kassa v3: ravintolan tuotteet avautuvat rivistä (käyttäjän Uber-malli 24.12.2026).
  const [itemsOpen, setItemsOpen] = useState(false)
  // Noutoaika: 'asap' = heti kun valmis, muuten kellonaika "18.30".
  const [pickupTime, setPickupTime] = useState('asap')
  const [pickupOpen, setPickupOpen] = useState(false)
  // Premium-kuljetus: lisämaksu, tilaus etusijalla kuljettajille (8.12.2026).
  const [premium, setPremium] = useState(false)
  const fetchedRestaurantIds = useRef(new Set())

  // Kassa näyttää aina yhden ravintolan tilauksen - oletuksena korin
  // ensimmäisen, ja useamman ravintolan korissa välilehdet vaihtavat sitä.
  const activeGroup = cart.groups.find((g) => g.restaurantId === activeRestaurantId) ?? cart.groups[0] ?? null
  const activeRestaurant = activeGroup ? restaurants[activeGroup.restaurantId] : null
  const activeRestaurantClosed = activeRestaurant?.is_open === false
  // Tilaus tästä ravintolasta jo käynnissä: maksunappi kertoo sen itse
  // (käyttäjän pyyntö 12.12.2026, ei erillistä virhelaatikkoa).
  const [activeOrderHere, setActiveOrderHere] = useState(false)
  const activeRestaurantIdForCheck = activeGroup?.restaurantId ?? null
  useEffect(() => {
    let cancelled = false
    setActiveOrderHere(false)
    if (step !== 'review' || !customer?.id || !activeRestaurantIdForCheck) return undefined
    hasActiveOrderAt(customer.id, activeRestaurantIdForCheck).then((busy) => {
      if (!cancelled) setActiveOrderHere(busy)
    })
    return () => {
      cancelled = true
    }
  }, [step, customer?.id, activeRestaurantIdForCheck])
  const restaurantLogo = activeGroup ? restaurantThumb(activeGroup.restaurantName, activeRestaurant?.image_url) : null
  const hasDeliveryCoords = Boolean(delivery.lat && delivery.lng)
  // Kuriirille menevä osoite: katu + porras/asunto, postinumero ja kaupunki.
  const fullDeliveryAddress = joinAddress(delivery)
  // Osoitekentän alla osoitteen tyyppi (Koti/Työ), jos se on profiilin osoite.
  const addressNote = sameAddress(delivery.address, customer?.address) ? addressTypeLabel(customer?.address_type) : ''
  const deliveryDistanceKm =
    activeRestaurant?.lat && activeRestaurant?.lng && delivery.lat && delivery.lng
      ? haversineKm({ lat: activeRestaurant.lat, lng: activeRestaurant.lng }, { lat: delivery.lat, lng: delivery.lng })
      : null
  const deliveryDistanceLabel =
    deliveryDistanceKm != null ? ` (${deliveryDistanceKm.toFixed(1).replace('.', ',')} km)` : ''

  // Esitäyttää myös osoitteen profiilista. Vain jos osoitetta ei vielä ole -
  // säilyttää käyttäjän oman valinnan, jos hän ehti valita osoitteen ennen
  // kuin customer ladataan.
  // Kirjautuneen asiakkaan tallennetut tiedot ovat kassassa aina valmiina
  // (käyttäjän pyyntö 27.10.2026): osoite koordinaatteineen, porras ja asunto
  // sekä ohjeet kuljettajalle (lib/customerAddress.js), myös jos selaimeen on
  // valittu jokin muu osoite. Kassassa tehty oma muutos (addressTouched) jää.
  // Ilman tallennettua osoitetta profiilin osoite täytetään vain tyhjään kenttään.
  useEffect(() => {
    if (!customer) return
    setDelivery((d) => {
      const contact = {
        name: d.name || customer.name || '',
        phone: d.phone || nationalPhone(customer.phone),
      }
      if (hasSavedAddress(customer) && !addressTouched.current) {
        const profileAddress = formatDisplayAddress(customer.address)
        return {
          ...d,
          ...contact,
          address: profileAddress,
          ...splitAddress(profileAddress),
          ...(customer.address_lat != null && customer.address_lng != null
            ? { lat: customer.address_lat, lng: customer.address_lng }
            : {}),
          ...savedApartmentParts(customer),
          notes: savedCourierNotes(customer),
        }
      }
      const profileAddress = d.address ? null : formatDisplayAddress(customer.address)
      return {
        ...d,
        ...contact,
        ...(profileAddress ? { address: profileAddress, ...splitAddress(profileAddress) } : {}),
      }
    })
    setCardName((n) => n || customer.name || '')
  }, [customer])

  useEffect(() => {
    cart.groups.forEach((group) => {
      if (fetchedRestaurantIds.current.has(group.restaurantId)) return
      fetchedRestaurantIds.current.add(group.restaurantId)
      getRestaurantById(group.restaurantId)
        .then((data) => setRestaurants((r) => ({ ...r, [group.restaurantId]: data })))
        .catch(() => {})
    })
  }, [cart.groups])

  useEffect(() => {
    if (step === 'payment' && !activeGroup) setStep('review')
  }, [step, activeGroup])

  // Korttisivu ja kassa aukeavat aina ylhäältä: muuten uusi näkymä jäi siihen
  // kohtaan, johon edellinen oli vieritetty (käyttäjä 29.12.2026).
  const cardPageOpen = step === 'payment' || step === 'processing'
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [cardPageOpen])

  useEffect(() => {
    if ((step === 'payment' || step === 'processing') && !paymentIntent) setStep('review')
  }, [step, paymentIntent])

  const activeSubtotal = activeGroup ? groupTotalCents(activeGroup) : 0
  const activePickupMinutes = activeRestaurant?.pickup_estimate_minutes ?? 25
  // Noudossa toivottu kellonaika on valmistumisaika; muuten arvio.
  const scheduledPickup = delivery.method === 'pickup' && pickupTime !== 'asap' ? pickupTime : null
  const readyAtNow = () =>
    scheduledPickup ? slotToDate(scheduledPickup) : new Date(Date.now() + activePickupMinutes * 60 * 1000)
  const isDeliveryOrder = delivery.method === 'delivery'
  const serviceFee = activeGroup ? serviceFeeFor(delivery.method) : 0
  // Noutokoodi (pickupOnly) ei alenna kotiinkuljetusta, vaikka se jäisi voimaan.
  const promoApplies = Boolean(promo) && (!promo.pickupOnly || delivery.method === 'pickup')
  const discountCents = promoApplies ? Math.min(promo.discountCents, activeSubtotal) : 0
  // Kotiinkuljetuksessa kuljetus lisätään vasta sovittuna.
  const premiumNow = delivery.method === 'delivery' && premium ? PREMIUM_FEE_CENTS : 0
  const totalNow = activeSubtotal + serviceFee - discountCents + premiumNow

  function resumeCheckout(restaurantId) {
    if (restaurants[restaurantId]?.is_open === false) return
    setCardName(customer?.name || '')
    setPayError('')
    setPromo(null)
    setPromoInput('')
    setPromoError('')
    setPaymentIntent(null)
    setOrder(null)
    setActiveRestaurantId(restaurantId)
    setStep('review')
  }

  async function applyPromo(e) {
    e.preventDefault()
    const code = promoInput.trim().toUpperCase()
    const found = PROMO_CODES[code]
    if (!found) {
      setPromoError('Koodi ei kelpaa')
      return
    }
    // Ensimmäisen tilauksen koodi: tarkistetaan jo kassalla, ettei virhe tule
    // vasta maksuvaiheessa (backend tarkistaa saman uudelleen).
    if (found.firstOrderOnly) {
      if (!customer?.id || !supabase) {
        setPromoError('Kirjaudu sisään käyttääksesi koodia')
        return
      }
      const { count, error } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('customer_id', customer.id)
        .neq('status', 'cancelled')
      if (error || (count ?? 0) > 0) {
        setPromoError('Koodi käy vain ensimmäiseen tilaukseen')
        return
      }
    }
    if (found.pickupOnly && delivery.method !== 'pickup') {
      setPromoError('Koodi koskee vain noutotilauksia - valitse Nouto')
      return
    }
    if (found.minSubtotalCents && activeSubtotal < found.minSubtotalCents) {
      setPromoError(`Koodi vaatii vähintään ${formatPrice(found.minSubtotalCents)} tilauksen`)
      return
    }
    let amount = found.type === 'percent' ? Math.round((activeSubtotal * found.value) / 100) : found.value
    if (found.maxDiscountCents) amount = Math.min(amount, found.maxDiscountCents)
    setPromo({ code, label: found.label, discountCents: amount, pickupOnly: Boolean(found.pickupOnly) })
    setPromoError('')
  }

  function removePromo() {
    setPromo(null)
    setPromoInput('')
    setPromoError('')
  }

  // Kentän virhe poistuu heti kun sitä korjataan, ei vasta seuraavalla maksuyrityksellä.
  function updateDelivery(field) {
    return (e) => {
      if (['street', 'postalCode', 'city', 'staircase', 'apartment', 'notes'].includes(field)) addressTouched.current = true
      setDelivery((d) => ({ ...d, [field]: e.target.value }))
      setDetailsErrors((errors) => {
        if (!errors[field]) return errors
        const { [field]: _fixed, ...rest } = errors
        return rest
      })
    }
  }

  // Kuljettaja tarvitsee osoitteen sijainnin: reitti, aika-arvio ja todiste
  // perillä (toimitus kuitataan kuljettajan sijainnilla osoitteessa). Profiilista
  // esitäytetyllä osoitteella sitä ei välttämättä ole, joten se haetaan ennen
  // maksua. Palauttaa { lat, lng } tai null - silloin osoitekenttään tulee virhe,
  // ja osoitteen voi valita kartalta.
  async function locateDeliveryAddress() {
    if (delivery.method !== 'delivery') return { lat: null, lng: null }
    if (delivery.lat != null && delivery.lng != null) return { lat: delivery.lat, lng: delivery.lng }
    try {
      const found = await geocodeAddress(fullDeliveryAddress)
      if (Number.isFinite(found?.lat) && Number.isFinite(found?.lng)) {
        setDelivery((d) => ({ ...d, lat: found.lat, lng: found.lng }))
        return { lat: found.lat, lng: found.lng }
      }
    } catch (err) {
      console.warn('[delivo-frontend] Toimitusosoitteen sijainnin haku epäonnistui:', err?.message ?? err)
    }
    setDetailsErrors((errors) => ({
      ...errors,
      address: 'Osoitetta ei löytynyt kartalta. Valitse osoite kartalta, jotta kuljettaja löytää perille.',
    }))
    return null
  }

  function validateDetails() {
    const next = {}
    if (delivery.name.trim().length < 2) next.name = 'Anna nimesi'
    if (delivery.phone.trim().length < 6) next.phone = 'Anna puhelinnumero'
    if (delivery.method === 'delivery') {
      if (!delivery.address.trim()) next.address = 'Valitse toimitusosoite'
      else {
        // Kartalta valitusta kohdasta puuttuu usein talon numero ("Metsurintie").
        if (!/\d/.test(delivery.street)) next.street = 'Lisää talon numero'
        if (!/^\d{5}$/.test(delivery.postalCode.trim())) next.postalCode = 'Anna 5-numeroinen postinumero'
        if (!delivery.city.trim()) next.city = 'Anna kaupunki'
      }
    }
    setDetailsErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleContinueToPayment(e) {
    e.preventDefault()
    if (activeRestaurantClosed || !validateDetails() || !activeGroup) return
    setCreatingIntent(true)
    setPayError('')
    try {
      // Sama ravintola ei saa kahta käynnissä olevaa tilausta (12.12.2026).
      if (await hasActiveOrderAt(customer?.id, activeGroup.restaurantId)) {
        setActiveOrderHere(true)
        return
      }
      if (!(await locateDeliveryAddress())) return
      const lines = activeGroup.lines.map((line) => ({
        menuItemId: line.item.id,
        quantity: line.quantity,
        optionIds: (line.selectedOptions ?? []).map((o) => o.optionId),
      }))
      const intent = await createPaymentIntent({
        restaurantId: activeGroup.restaurantId,
        deliveryMethod: delivery.method,
        promoCode: promoApplies ? promo.code : null,
        lines,
        premium: premiumNow > 0,
      })
      setPaymentIntent(intent)
      setStep('payment')
    } catch (err) {
      setPayError((!(err instanceof TypeError) && err.message) || 'Maksun aloitus epäonnistui. Yritä uudelleen.')
    } finally {
      setCreatingIntent(false)
    }
  }

  // Seurantanäkymä (OrderTrackingModal) lukee samaa muotoa kuin tietokannan
  // orders-rivi, jotta sama näkymä toimii heti tilauksen jälkeen ja myöhemmin
  // aktiivisen tilauksen kuplasta. estimated_ready_at on ruoan valmistumisaika -
  // kuljetusajan lisää estimatedArrivalAt itse. orderRow on tallennettu rivi
  // (osoitteen koordinaatit voivat olla haettu vasta tallennettaessa).
  function buildTrackingOrder({ orderRow, readyAt, totalCents, group }) {
    const restaurant = restaurants[group.restaurantId]
    const isDelivery = delivery.method === 'delivery'
    return {
      id: orderRow.id,
      order_number: orderRow.order_number,
      status: orderRow.status ?? 'pending',
      bidding_expires_at: orderRow.bidding_expires_at ?? null,
      delivery_method: delivery.method,
      created_at: new Date().toISOString(),
      estimated_ready_at: readyAt.toISOString(),
      delivery_address: isDelivery ? fullDeliveryAddress : null,
      delivery_notes: orderRow.delivery_notes ?? null,
      delivery_lat: isDelivery ? orderRow.delivery_lat : null,
      delivery_lng: isDelivery ? orderRow.delivery_lng : null,
      total_cents: totalCents,
      // Maksut erittelyyn (Tilauksen tiedot), samat kuin tallennetulla rivillä.
      delivery_fee_cents: orderRow?.delivery_fee_cents ?? 0,
      service_fee_cents: orderRow?.service_fee_cents ?? 0,
      discount_cents: orderRow?.discount_cents ?? 0,
      promo_code: orderRow?.promo_code ?? null,
      restaurants: {
        name: group.restaurantName,
        lat: restaurant?.lat,
        lng: restaurant?.lng,
        address: restaurant?.address,
        image_url: restaurant?.image_url,
      },
      order_items: group.lines.map((line) => ({
        id: line.item.id + (line.optionsKey ?? ''),
        quantity: line.quantity,
        name: line.item.name,
        image_url: line.item.image_url ?? null,
        unit_price_cents: lineUnitPriceCents(line),
        selected_options: line.selectedOptions ?? [],
      })),
    }
  }

  // Tilausrivi ja tilausrivit tietokantaan - yhteinen pikamaksulle ja
  // Stripe-maksulle. Palauttaa tallennetun orders-rivin tai heittää virheen.
  // estimatedReadyAt on ruoan valmistumisaika - ei toimitusaikaa, jonka
  // estimatedArrivalAt lisää toimitustilauksille itse.
  async function saveOrderRows({ restaurantId, lines, totals, estimatedReadyAt, deliveryCoords, paymentIntentId }) {
    const isDelivery = delivery.method === 'delivery'
    const deliveryNotes = [
      scheduledPickup ? `Noudetaan klo ${scheduledPickup}` : null,
      isDelivery && delivery.leaveAtDoor ? 'Jätä ovelle' : null,
      delivery.notes.trim() || null,
    ]
      .filter(Boolean)
      .join(' - ')

    // Koordinaatit haetaan jo ennen maksua (locateDeliveryAddress). Tässä vain
    // varmistus: jo maksettu tilaus tallennetaan, vaikka haku epäonnistuisi.
    let deliveryLat = deliveryCoords?.lat ?? delivery.lat
    let deliveryLng = deliveryCoords?.lng ?? delivery.lng
    if (isDelivery && (deliveryLat == null || deliveryLng == null) && fullDeliveryAddress) {
      try {
        const found = await geocodeAddress(fullDeliveryAddress)
        if (Number.isFinite(found?.lat) && Number.isFinite(found?.lng)) {
          deliveryLat = found.lat
          deliveryLng = found.lng
        }
      } catch (err) {
        console.warn('[delivo-frontend] Toimitusosoitteen koordinaattien haku epäonnistui:', err?.message ?? err)
      }
    }

    const { data: orderRow, error: orderError } = await supabase
      .from('orders')
      .insert({
        restaurant_id: restaurantId,
        customer_id: customer.id,
        delivery_method: delivery.method,
        delivery_name: delivery.name.trim(),
        delivery_phone: internationalPhone(delivery.phone),
        delivery_address: isDelivery ? fullDeliveryAddress : null,
        delivery_lat: isDelivery ? deliveryLat : null,
        delivery_lng: isDelivery ? deliveryLng : null,
        delivery_notes: deliveryNotes || null,
        subtotal_cents: totals.subtotalCents,
        delivery_fee_cents: totals.deliveryFeeCents,
        service_fee_cents: totals.serviceFeeCents,
        discount_cents: totals.discountCents,
        promo_code: totals.promoCode,
        total_cents: totals.totalCents,
        // Premium omiin sarakkeisiinsa (migraatio 0069) vain, kun se on valittu.
        ...(premiumNow > 0 ? { delivery_premium: true, premium_fee_cents: premiumNow } : {}),
        estimated_ready_at: estimatedReadyAt.toISOString(),
        // Kortin varaus, jonka backend veloittaa ravintolan hyväksyessä.
        ...(paymentIntentId ? { payment_intent_id: paymentIntentId } : {}),
      })
      .select()
      .single()
    // Tietokannan esto (0070): sama ravintola, tilaus jo käynnissä.
    if (orderError?.message?.includes('active_order_same_restaurant')) {
      setActiveOrderHere(true)
      throw new Error('Tilaus tästä ravintolasta on jo käynnissä.')
    }
    if (orderError || !orderRow) throw orderError ?? new Error('Tilausriviä ei palautettu')

    const { error: itemsError } = await supabase.from('order_items').insert(
      lines.map((line) => ({
        order_id: orderRow.id,
        menu_item_id: line.item.id,
        name: line.item.name,
        price_cents: line.item.price_cents,
        unit_price_cents: lineUnitPriceCents(line),
        selected_options: line.selectedOptions ?? [],
        quantity: line.quantity,
      })),
    )
    if (itemsError) throw itemsError

    return orderRow
  }

  // Pikamaksu (Google Pay / Apple Pay / kortti -napit): maksu on vielä
  // simuloitu, mutta tilaus on oikea orders-rivi, jonka ravintolan dashboard,
  // kuljettaja-app ja "Seuraa tilausta" -kupla näkevät. Summat samat kuin kassan
  // yhteenvedossa.
  async function placeOrderWithSimulatedPayment() {
    if (activeRestaurantClosed || !activeGroup || placingOrder || !validateDetails()) return
    if (!customer) {
      setPayError('Kirjaudu sisään tehdäksesi tilauksen.')
      return
    }
    if (await hasActiveOrderAt(customer.id, activeGroup.restaurantId)) {
      setActiveOrderHere(true)
      return
    }
    setPlacingOrder(true)
    setPayError('')
    const { restaurantId, lines } = activeGroup
    const estimatedReadyAt = readyAtNow()
    // Maksuanimaatio: ensin "Maksetaan…", onnistuessa "Maksu hyväksytty" (15.11.2026).
    const animStarted = Date.now()
    setPayAnim({ phase: 'processing', method: quickPayMethod, amountCents: totalNow })
    try {
      const deliveryCoords = await locateDeliveryAddress()
      if (!deliveryCoords) {
        setPayAnim(null)
        return
      }
      const orderRow = await saveOrderRows({
        restaurantId,
        lines,
        estimatedReadyAt,
        deliveryCoords,
        totals: {
          subtotalCents: activeSubtotal,
          deliveryFeeCents: 0,
          serviceFeeCents: serviceFee,
          discountCents,
          promoCode: promoApplies ? promo.code : null,
          totalCents: totalNow - premiumNow,
        },
      })
      // Käsittely näkyy vähintään hetken, sitten onnistuminen ennen vahvistusta.
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 900 - (Date.now() - animStarted))))
      showPaymentDone()
      setOrder(
        buildTrackingOrder({
          orderRow,
          readyAt: estimatedReadyAt,
          totalCents: totalNow - premiumNow,
          group: activeGroup,
        }),
      )
      cart.clearRestaurant(restaurantId)
      setActiveRestaurantId(null)
      setStep('success')
    } catch (err) {
      // Ravintola sulkeutui kassan ollessa auki: tietokanta hylkää tilauksen
      // (migraatio 0045). Merkitään ravintola kiinni, jolloin kassa näyttää
      // kiinni-ilmoituksen ja maksunappi lukittuu.
      if (err?.message === 'restaurant_closed') {
        setRestaurants((current) => ({ ...current, [restaurantId]: { ...current[restaurantId], is_open: false } }))
        return
      }
      console.error('[delivo-frontend] Tilauksen tallennus epäonnistui:', err?.message ?? err)
      setPayError('Tilauksen tallennus epäonnistui. Yritä uudelleen.')
    } finally {
      setPayAnim((current) => (current?.phase === 'done' ? current : null))
      setPlacingOrder(false)
    }
  }

  // "Maksu hyväksytty" jää seuraavan sivun päälle ja häipyy itse.
  function showPaymentDone() {
    setPayAnim((current) => current && { ...current, phase: 'done' })
    setTimeout(() => setPayAnim(null), PAY_DONE_MS)
  }

  async function handlePaymentSucceeded() {
    if (!activeGroup || !customer || !paymentIntent) return
    const { restaurantId, lines } = activeGroup
    const estimatedReadyAt = readyAtNow()
    const animStarted = Date.now()
    setPayAnim({ phase: 'processing', method: 'visa', amountCents: paymentIntent.totalCents + (paymentIntent.premiumFeeCents ?? 0) })

    let orderRow
    try {
      orderRow = await saveOrderRows({
        restaurantId,
        lines,
        estimatedReadyAt,
        totals: {
          subtotalCents: paymentIntent.subtotalCents,
          deliveryFeeCents: paymentIntent.deliveryFeeCents,
          serviceFeeCents: paymentIntent.serviceFeeCents,
          discountCents: paymentIntent.discountCents,
          promoCode: paymentIntent.promoCode,
          totalCents: paymentIntent.totalCents,
        },
        paymentIntentId: paymentIntent.paymentIntentId,
      })
    } catch {
      orderRow = null
    }

    if (!orderRow) {
      setPayAnim(null)
      setPayError(
        'Maksu onnistui, mutta tilauksen tallennus epäonnistui. Älä maksa uudelleen - ota yhteyttä asiakaspalveluun.',
      )
      setStep('payment')
      return
    }

    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 500 - (Date.now() - animStarted))))
    showPaymentDone()
    setOrder(
      buildTrackingOrder({
        orderRow,
        readyAt: estimatedReadyAt,
        totalCents: paymentIntent.totalCents,
        group: activeGroup,
      }),
    )
    cart.clearRestaurant(restaurantId)
    setActiveRestaurantId(null)
    setPaymentIntent(null)
    setStep('success')
  }

  const remainingGroups = order ? cart.groups : []
  const orderArrival = order
    ? estimatedArrivalAt(order)?.toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' })
    : null
  const hasMobileFixedCta = (step === 'review' && cart.count > 0) || step === 'payment' || step === 'processing'
  const hasDetailsErrors = Object.keys(detailsErrors).length > 0

  // Kirjautumaton ohjataan tavalliseen kirjautumisnäkymään (käyttäjän pyyntö
  // 9.11.2026: ei ostoskorin omaa kirjautumisikkunaa). Kirjautumisen jälkeen
  // palataan ostoskoriin (state.from). overHome: kirjautumisen taustalla etusivu,
  // ei ostoskori (joka ohjaisi taas tänne ja jättäisi valkoisen näkymän).
  if (authStatus !== 'loading' && !isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: '/ostoskori', overHome: true }} />
  }

  // Kassalle vain tarkalla toimitusosoitteella (käyttäjän pyyntö 30.10.2026 -
  // kassa täyttää osoitteen itse profiilista): ilman tallennettua osoitetta ensin
  // sama lomake kuin rekisteröitymisessä (asunnon tyyppi, osoite kartalta,
  // lisätiedot, ohjeet). Tallennus päivittää asiakkaan, jolloin kassa aukeaa.
  if (session && customer && !hasSavedAddress(customer) && step === 'review' && cart.count > 0) {
    return (
      <div className="page page--cart">
        <div className="cart-topbar">
          <button
            type="button"
            className="cart-topbar__back"
            aria-label="Takaisin"
            onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/ravintolat'))}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M12 5 7 10l5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <Link to="/ravintolat" className="cart-topbar__logo" aria-label="Bidrop etusivulle">
            <DelivoLogo />
          </Link>
          <AccountMenu currentPath="/ostoskori" />
        </div>
        <main className="auth-page register-address cart-address-gate">
          <div className="auth-card">
            <h1 id="auth-title">Minne tilaus tuodaan?</h1>
            <p className="cart-address-gate__hint">Täytä toimitusosoite ennen kassalle siirtymistä. Se tallentuu tiliisi.</p>
            <DeliveryAddressForm
              customer={customer}
              userId={session.user.id}
              submitLabel="Jatka kassalle"
              onDone={() => window.scrollTo(0, 0)}
            />
          </div>
        </main>
      </div>
    )
  }

  // Ravintola ja tuotteet: työpöydällä omana osiona, puhelimella yhteenvedossa
  // (käyttäjä 26.12.2026: kassa jaettu osiin Toimitus, Maksu ja Yhteenveto).
  const restoSection = () => (
    <section className="checkout-section checkout-resto">
      <button
        type="button"
        className="checkout-resto__row"
        aria-expanded={itemsOpen}
        onClick={() => setItemsOpen((o) => !o)}
      >
        <span className="checkout-resto__logo" aria-hidden="true">
          {restaurantLogo ? (
            <img
              src={restaurantLogo.src}
              alt=""
              className={restaurantLogo.logo ? 'brand-thumb-logo' : undefined}
              style={restaurantLogo.style}
            />
          ) : (
            activeGroup.restaurantName?.trim().charAt(0).toUpperCase() || '?'
          )}
        </span>
        <span className="checkout-resto__text">
          <strong>{headerName(activeGroup.restaurantName)}</strong>
          <small>
            {groupCount(activeGroup)} {groupCount(activeGroup) === 1 ? 'tuote' : 'tuotetta'}
            {` · ${formatPrice(activeSubtotal)}`}
          </small>
        </span>
        <ChevronDown className="checkout-resto__chevron" size={20} strokeWidth={2} aria-hidden="true" />
      </button>
      {itemsOpen && (
        <>
          <ul className="checkout-items">
            {activeGroup.lines.map((line) => {
              const key = line.item.id + (line.optionsKey ?? '')
              return (
                <li className="checkout-item" key={key}>
                  <div className="checkout-item__media">
                    {line.item.image_url ? (
                      <img src={line.item.image_url} alt="" />
                    ) : (
                      <UtensilsCrossed size={20} strokeWidth={1.6} aria-hidden="true" />
                    )}
                  </div>
                  <div className="checkout-item__info">
                    <span className="checkout-item__name">{line.item.name}</span>
                    {line.selectedOptions?.map((o) => (
                      <span className="checkout-item__option" key={o.optionId ?? o.name}>
                        {o.groupName ? `${o.groupName}: ` : ''}
                        {o.name}
                      </span>
                    ))}
                    <span className="checkout-item__price">{formatPrice(lineUnitPriceCents(line) * line.quantity)}</span>
                  </div>
                  {/* Oma määränvalitsin aina näkyvissä (käyttäjä: ei numeroruutua, 8.12.2026). */}
                  <div className="quantity-stepper quantity-stepper--sm checkout-item__stepper">
                    <button
                      type="button"
                      aria-label={
                        line.quantity === 1
                          ? `Poista ${line.item.name} korista`
                          : `Vähennä tuotteen ${line.item.name} määrää`
                      }
                      onClick={() =>
                        cart.setQuantity(activeGroup.restaurantId, line.item.id, line.quantity - 1, line.optionsKey)
                      }
                    >
                      {line.quantity === 1 ? (
                        <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <Minus size={14} strokeWidth={2.2} aria-hidden="true" />
                      )}
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Lisää tuotteen ${line.item.name} määrää`}
                      onClick={() =>
                        cart.setQuantity(activeGroup.restaurantId, line.item.id, line.quantity + 1, line.optionsKey)
                      }
                    >
                      <Plus size={14} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          <Link to={`/ravintola/${activeGroup.restaurantId}`} className="checkout-resto__add">
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
            Lisää tuotteita
          </Link>
        </>
      )}
    </section>
  )

  // Maksunappi ja osoitteen valinta: samat puhelimella ja työpöydällä.
  const payButton = () =>
    activeOrderHere ? (
        <button type="button" className="payment-submit payment-submit--busy" disabled>
          Tilaus tästä ravintolasta on jo käynnissä
        </button>
      ) : (
      <button
        type="button"
        className={`payment-submit payment-submit--${quickPayMethod}`}
        disabled={activeRestaurantClosed || placingOrder || creatingIntent}
        onClick={quickPayMethod === 'visa' ? handleContinueToPayment : placeOrderWithSimulatedPayment}
        aria-label={
          quickPayMethod === 'google'
            ? `Maksa ${formatPrice(totalNow)} Google Paylla`
            : quickPayMethod === 'apple'
              ? `Maksa ${formatPrice(totalNow)} Apple Paylla`
              : undefined
        }
      >
        {quickPayMethod === 'google' && (
          <>
            Maksa
            <span className="payment-submit__brand">
              <GooglePayIcon />
              Pay
            </span>
          </>
        )}
        {quickPayMethod === 'apple' && (
          <>
            Maksa
            <span className="payment-submit__brand payment-submit__brand--apple">
              <ApplePayIcon />
              Pay
            </span>
          </>
        )}
        {quickPayMethod === 'visa' &&
          (creatingIntent ? (
            <span className="payment-submit__spinner" />
          ) : (
            <>
              Maksa<span className="payment-submit__sum">{formatPrice(totalNow)}</span>
            </>
          ))}
      </button>
    )

  const addressPicker = () =>
    addressModalOpen && (
      <AddressPickerModal
        title="Toimitusosoite"
        initial={
          delivery.address ? { address: delivery.address, lat: delivery.lat, lng: delivery.lng } : null
        }
        onConfirm={({ address, lat, lng }) => {
          const parts = splitAddress(address)
          addressTouched.current = true
          setDelivery((d) => ({ ...d, address, ...parts, lat, lng }))
          setAddressFieldsOpen(!addressPartsComplete(parts))
          setAddressModalOpen(false)
        }}
        onClose={closeAddressModal}
      />
    )

  // Korttisivun osat, samat puhelimella (PhoneCardPayment.jsx) ja työpöydällä.
  const onCardPage = (step === 'payment' || step === 'processing') && Boolean(activeGroup && paymentIntent)
  const leaveCardPage = () => {
    setPayError('')
    setStep('review')
  }
  const cardFields = () => (
    <Elements stripe={stripePromise} options={{ locale: 'fi', fonts: STRIPE_FONTS }}>
      <StripeCardSection
        clientSecret={paymentIntent.clientSecret}
        cardName={cardName}
        setCardName={setCardName}
        customerEmail={customer?.email}
        disabled={activeRestaurantClosed}
        processing={step === 'processing'}
        setProcessing={(processing) => {
          if (processing) setPayError('')
          setStep(processing ? 'processing' : 'payment')
        }}
        onSuccess={handlePaymentSucceeded}
        onError={(message) => {
          setPayError(message)
          setStep('payment')
        }}
      />
    </Elements>
  )
  // Varaus on suurempi kuin loppusumma: backend varaa myös suurimman mahdollisen
  // kuljetushinnan (payments.js, authorizedCents).
  const cardNote = () => (
    <>
      {paymentIntent.authorizedCents > paymentIntent.totalCents
        ? `Kortiltasi varataan enintään ${formatPrice(paymentIntent.authorizedCents)}, koska kuljetuksen hinta sovitaan vasta maksun jälkeen. `
        : 'Kortiltasi varataan tilauksen summa. '}
      Maksu veloitetaan, kun ravintola on hyväksynyt tilauksen.
    </>
  )
  const cardPayButton = () => (
    <button
      type="submit"
      form={CARD_FORM_ID}
      className="payment-submit payment-submit--visa"
      disabled={activeRestaurantClosed || step === 'processing'}
      aria-label={step === 'processing' ? 'Maksua käsitellään' : undefined}
    >
      {step === 'processing' ? (
        <span className="payment-submit__spinner" />
      ) : (
        <>
          Maksa
          <span className="payment-submit__sum">
            {formatPrice(paymentIntent.totalCents + (paymentIntent.premiumFeeCents ?? 0))}
          </span>
        </>
      )}
    </button>
  )

  // Puhelimen kassan tuotteet (PhoneCheckout.jsx).
  const phoneItems = () => (
    <>
      <ul>
        {activeGroup.lines.map((line) => {
          const change = (next) => cart.setQuantity(activeGroup.restaurantId, line.item.id, next, line.optionsKey)
          return (
            <li className="kassa-items__line" key={line.item.id + (line.optionsKey ?? '')}>
              {line.item.image_url && <img src={line.item.image_url} alt="" />}
              <span className="kassa-items__text">
                {line.item.name.replace(/(\s)-/g, '$1\u2011')}
                {line.selectedOptions?.length > 0 && <small>{line.selectedOptions.map((o) => o.name).join(', ')}</small>}
                <span>{formatPrice(lineUnitPriceCents(line) * line.quantity)}</span>
              </span>
              <span className="kassa-items__stepper">
                <button
                  type="button"
                  aria-label={line.quantity === 1 ? `Poista ${line.item.name} korista` : `Vähennä tuotteen ${line.item.name} määrää`}
                  onClick={() => change(line.quantity - 1)}
                >
                  {line.quantity === 1 ? <Trash2 size={16} strokeWidth={2} aria-hidden="true" /> : <Minus size={16} strokeWidth={2.2} aria-hidden="true" />}
                </button>
                <span aria-live="polite">{line.quantity}</span>
                <button type="button" aria-label={`Lisää tuotteen ${line.item.name} määrää`} onClick={() => change(line.quantity + 1)}>
                  <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </span>
            </li>
          )
        })}
      </ul>
      <Link to={`/ravintola/${activeGroup.restaurantId}`} className="kassa-items__add">
        <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
        Lisää tuotteita
      </Link>
    </>
  )

  return (
    <div className="page page--cart">
      {/* Uusi ostoskori (käyttäjän valinta 8.12.2026): tietokoneella sivuston
          normaali yläpalkki, logo vasemmalla - ei keskitettyä logoa. */}
      {step !== 'success' && (
        // Maksun aikana yläpalkista ei pääse pois kesken (inert).
        <div className="cart-mainheader" inert={step === 'processing'}>
          {/* Tyhjässä korissa myös osoiterivi, kuten etusivulla (käyttäjä 26.12.2026).
              Kassalla osoite on omassa kohdassaan. */}
          <MainHeader alwaysHome mobileTop={step === 'review' && cart.count === 0} slideAddress />
        </div>
      )}
      {/* Vanha puhelimen kassapalkki (takaisin, logo, tili) pois käytöstä 10.12.2026. */}
      {SHOW_CART_TOPBAR && step !== 'success' && (
        <div className="cart-topbar cart-topbar--main">
          {/* Pyöreä takaisin-nuoli kuten ravintola- ja kategoriasivuilla (käyttäjä
              halusi vaihtaa "× Poistu ostoskorista" -napin). Palaa edelliselle
              sivulle; jos kassalle tultiin suoraan linkistä, etusivulle. */}
          <button
            type="button"
            className="cart-topbar__back"
            aria-label="Takaisin"
            onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/ravintolat'))}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M12 5 7 10l5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <Link to="/ravintolat" className="cart-topbar__logo" aria-label="Bidrop etusivulle">
            <DelivoLogo />
          </Link>
          <AccountMenu currentPath="/ostoskori" />
        </div>
      )}

      <main
        className={`cart-page${hasMobileFixedCta ? ' cart-page--fixed-cta' : ''}`}
      >
        {step === 'review' && cart.count === 0 && (
          <>
            <EmptyCart />
            <BottomNav />
          </>
        )}

        {/* Kassa "Flat lista" -mallilla (käyttäjän valinta 30.10.2026): ei laatikoita,
            osiot erotetaan ohuin viivoin. Ylhäällä ravintola ja toimitusaika, sitten
            toimitus riveinä (ikoni + nuoli), tilaus ja yhteenveto. Työpöydällä
            yhteenveto ja maksu oikealla, puhelimella maksunappi kiinni alareunassa. */}
        {step === 'review' && cart.count > 0 && activeGroup && phoneCheckout && (
          <>
            <PhoneCheckout
              groups={cart.groups}
              group={activeGroup}
              onGroup={setActiveRestaurantId}
              restaurant={activeRestaurant}
              closed={activeRestaurantClosed}
              delivery={delivery}
              setDelivery={setDelivery}
              updateDelivery={updateDelivery}
              addressNote={addressNote}
              addressFieldsOpen={addressFieldsOpen}
              errors={detailsErrors}
              payError={payError}
              onAddress={() => setAddressModalOpen(true)}
              pickupMinutes={activePickupMinutes}
              pickupTime={pickupTime}
              setPickupTime={setPickupTime}
              pickupSlots={pickupSlots}
              renderPickupWheel={(slots) => <PickupWheel slots={slots} value={pickupTime} onChange={setPickupTime} />}
              payMethods={PAY_LIST}
              payMethod={quickPayMethod}
              setPayMethod={setQuickPayMethod}
              promo={promo}
              promoApplies={promoApplies}
              promoInput={promoInput}
              setPromoInput={setPromoInput}
              promoError={promoError}
              applyPromo={applyPromo}
              removePromo={removePromo}
              subtotalCents={activeSubtotal}
              discountCents={discountCents}
              serviceFeeCents={serviceFee}
              totalCents={totalNow}
              distanceLabel={deliveryDistanceLabel}
              items={phoneItems()}
              payButton={payButton()}
              onClose={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(`/ravintola/${activeGroup.restaurantId}`))}
            />
            {addressPicker()}
          </>
        )}

        {step === 'review' && cart.count > 0 && activeGroup && !phoneCheckout && (
          // Kassa v3 (käyttäjä 24.12.2026): kaikki valkoista, ei kortteja (checkout--v3, Cart.css loppu).
          <div className="checkout checkout--v2 checkout--v3">
            <div className="checkout__main">
              <header className="checkout__head">
                {cart.groups.length > 1 && (
                  <>
                    <div className="checkout-tabs" role="tablist" aria-label="Tilattava ravintola">
                      {cart.groups.map((group) => {
                        const selected = group.restaurantId === activeGroup.restaurantId
                        return (
                          <button
                            key={group.restaurantId}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            className={`checkout-tab${selected ? ' checkout-tab--active' : ''}`}
                            onClick={() => setActiveRestaurantId(group.restaurantId)}
                          >
                            {headerName(group.restaurantName)}
                            <span className="checkout-tab__count">{groupCount(group)}</span>
                          </button>
                        )
                      })}
                    </div>
                    <p className="checkout__hint">Eri ravintoloiden tilaukset maksetaan ja toimitetaan erikseen.</p>
                  </>
                )}

                {/* Puhelimella "Kassa"-otsikon tilalla takaisin-nappi ja ravintola
                    (käyttäjän pyyntö 10.12.2026). Työpöydällä piilossa (Cart.css). */}
                {/* Vie aina suoraan ravintolan sivulle (käyttäjä: "ei toimi", 10.12.2026);
                    logo nimen vieressä. */}
                {/* Vaihepalkki (Ruoat – Kassa – Seuranta) poistettu (käyttäjä 23.12.2026). */}
                <h1>Kassa</h1>
                {/* Ravintola vain pienenä rivinä (käyttäjä: ei saa näkyä isolla). */}
                <p className="checkout-from">
                  <span className="checkout-from__logo" aria-hidden="true">
                    {restaurantLogo ? (
                      <img
                        src={restaurantLogo.src}
                        alt=""
                        className={restaurantLogo.logo ? 'brand-thumb-logo' : undefined}
                        style={restaurantLogo.style}
                      />
                    ) : (
                      activeGroup.restaurantName?.trim().charAt(0).toUpperCase() || '?'
                    )}
                  </span>
                  {/* Vain ravintolan nimi, ei toimitusaikaa (käyttäjän pyyntö 10.11.2026). */}
                  {headerName(activeGroup.restaurantName)}
                </p>
                {/* Kartta ravintolasta (ja toimituksessa reitti kotiin) otsikon alla
                    (käyttäjän pyyntö 10.11.2026). */}
                {activeRestaurant?.lat && activeRestaurant?.lng && (
                  <div className="checkout-map">
                    <DeliveryRouteMap
                      restaurant={activeRestaurant}
                      destination={
                        delivery.method === 'delivery' && delivery.lat && delivery.lng
                          ? { lat: delivery.lat, lng: delivery.lng, address: delivery.address }
                          : undefined
                      }
                      pickupOnly={delivery.method !== 'delivery'}
                      showEta={false}
                    />
                  </div>
                )}
              </header>

              {activeRestaurantClosed && (
                <p className="checkout-notice">
                  {activeGroup.restaurantName} on juuri nyt kiinni, joten tilausta ei voi tehdä.
                </p>
              )}

              {/* Järjestys käyttäjän pyynnöstä (30.10.2026): ensin toimitus vai nouto,
                  sitten tuotteet, sen jälkeen toimitus- ja yhteystiedot. */}
              <section className="checkout-section checkout-method" aria-label="Toimitus vai nouto">
                {/* Oma otsikko kuten muilla osioilla (käyttäjä: yläosa oli "random", 8.12.2026). */}
                <div className="checkout-section__head">
                  <h2>Toimitus</h2>
                </div>
                <div className="delivery-method">
                  <span
                    className="delivery-method__thumb"
                    style={{ transform: delivery.method === 'pickup' ? 'translateX(100%)' : 'translateX(0)' }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    className={`delivery-method__option${delivery.method === 'delivery' ? ' delivery-method__option--active' : ''}`}
                    onClick={() => setDelivery((d) => ({ ...d, method: 'delivery' }))}
                  >
                    <Truck className="delivery-method__icon" size={22} strokeWidth={1.9} aria-hidden="true" />
                    <span className="delivery-method__text">
                      Kotiinkuljetus
                      <small>Kuljettajat tarjoavat hinnan</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`delivery-method__option${delivery.method === 'pickup' ? ' delivery-method__option--active' : ''}`}
                    onClick={() => setDelivery((d) => ({ ...d, method: 'pickup' }))}
                  >
                    <Footprints className="delivery-method__icon" size={22} strokeWidth={1.9} aria-hidden="true" />
                    <span className="delivery-method__text">
                      Nouto
                      <small>Hae itse ravintolasta</small>
                    </span>
                  </button>
                </div>
                {/* Toimitusvaihtoehdot (käyttäjän pyyntö 8.12.2026): Premium on
                    nopeampi - lisämaksu kuljettajalle ja tilaus etusijalla. */}
                {SHOW_PREMIUM && delivery.method === 'delivery' && (
                  <div className="checkout-speed" role="radiogroup" aria-label="Toimitusvaihtoehto">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={premium}
                      className={`checkout-speed__option${premium ? ' is-active' : ''}`}
                      onClick={() => setPremium(true)}
                    >
                      <span className="checkout-speed__text">
                        <span className="checkout-speed__title">
                          Premium
                          <Zap size={15} strokeWidth={2.4} aria-hidden="true" />
                        </span>
                        <small>Suoraan sinulle</small>
                      </span>
                      <span className="checkout-speed__price">+{formatPrice(PREMIUM_FEE_CENTS)}</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={!premium}
                      className={`checkout-speed__option${!premium ? ' is-active' : ''}`}
                      onClick={() => setPremium(false)}
                    >
                      <span className="checkout-speed__text">
                        Normaali
                        <small>
                          {(activeRestaurant?.pickup_estimate_minutes ?? 15) + 10}–{(activeRestaurant?.pickup_estimate_minutes ?? 15) + 20} min
                        </small>
                      </span>
                    </button>
                  </div>
                )}
              </section>

              <section className="checkout-section checkout-details">
                <div className="checkout-section__head">
                  <h2>{delivery.method === 'delivery' ? 'Toimitustiedot' : 'Nouto'}</h2>
                </div>
                {delivery.method === 'delivery' ? (
                  <>
                    <div className="checkout-group">
                      {/* Osoite valitaan kartalta: rivi avaa osoitteen valinnan. */}
                      <button
                        type="button"
                        id="delivery-address"
                        className="checkout-group__row"
                        aria-label={`Toimitusosoite: ${fullDeliveryAddress || 'ei valittu'}. Muuta osoitetta`}
                        onClick={() => setAddressModalOpen(true)}
                      >
                        <MapPin className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                        <span className="checkout-group__text">
                          {addressNote && <strong>{addressNote}</strong>}
                          <span className={addressNote ? undefined : 'checkout-group__main'}>
                            {joinAddress({ ...delivery, staircase: '', apartment: '' }) || 'Valitse toimitusosoite'}
                          </span>
                        </span>
                        <ChevronRight className="checkout-group__chevron" size={18} strokeWidth={1.8} aria-hidden="true" />
                      </button>

                      {/* Porras ja asunto omina kenttinään vierekkäin (käyttäjä 26.12.2026).
                          Tallennetulla toimisto-osoitteella vain yrityksen nimi. */}
                      <div className="checkout-group__row">
                        <Building2 className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                        {addressNote !== 'Toimisto' && (
                          <label className="checkout-group__field" htmlFor="delivery-staircase">
                            <span>Porras</span>
                            <input
                              id="delivery-staircase"
                              type="text"
                              placeholder="Esim. A"
                              value={delivery.staircase}
                              onChange={updateDelivery('staircase')}
                            />
                          </label>
                        )}
                        <label className="checkout-group__field" htmlFor="delivery-apartment">
                          <span>{addressNote === 'Toimisto' ? 'Yritys' : 'Asunto'}</span>
                          <input
                            id="delivery-apartment"
                            type="text"
                            autoComplete="address-line2"
                            placeholder={addressNote === 'Toimisto' ? 'Yrityksen nimi' : 'Esim. 7'}
                            value={delivery.apartment}
                            onChange={updateDelivery('apartment')}
                          />
                        </label>
                      </div>

                      <label className="checkout-group__row" htmlFor="delivery-notes">
                        <MessageCircle className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                        <span className="checkout-group__field">
                          <span>Ohjeet kuljettajalle</span>
                          <textarea
                            id="delivery-notes"
                            rows={1}
                            placeholder="Esim. ovikoodi tai kerros"
                            value={delivery.notes}
                            onChange={updateDelivery('notes')}
                          />
                        </span>
                      </label>

                      <div className="checkout-group__row">
                        <DoorClosed className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                        <span className="checkout-group__text">
                          <span className="checkout-group__main">Jätä tilaus ovelle</span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={delivery.leaveAtDoor}
                          aria-label="Jätä tilaus ovelle"
                          className={`toggle-switch${delivery.leaveAtDoor ? ' toggle-switch--on' : ''}`}
                          onClick={() => setDelivery((d) => ({ ...d, leaveAtDoor: !d.leaveAtDoor }))}
                        >
                          <span className="toggle-switch__thumb" />
                        </button>
                      </div>
                    </div>
                    {detailsErrors.address && <span className="payment-field__error">{detailsErrors.address}</span>}
                    {/* Arvioitu toimitusaika omalla rivillään (v3, Uber-malli 24.12.2026). */}
                    <div className="checkout-eta">
                      <strong>Tavoiteltu toimitusaika</strong>
                      <span>
                        n. {(activeRestaurant?.pickup_estimate_minutes ?? 15) + 10}–{(activeRestaurant?.pickup_estimate_minutes ?? 15) + 20} min
                      </span>
                    </div>
                    {addressPicker()}

                    {delivery.address && addressFieldsOpen && (
                      <div className="checkout-address-fix">
                        <div className="checkout-panel-head">
                          <p
                            className={`checkout-address-fix__hint${
                              addressPartsComplete(delivery) ? ' checkout-address-fix__hint--ok' : ''
                            }`}
                          >
                            {addressPartsComplete(delivery)
                              ? 'Osoite on nyt kunnossa.'
                              : 'Täydennä osoite, jotta kuljettaja löytää perille.'}
                          </p>
                          {/* Kun osoite on kunnossa, kentät saa piiloon - sama kuin
                              yhteystietojen "Valmis". */}
                          {addressPartsComplete(delivery) && (
                            <button
                              type="button"
                              className="checkout-panel-head__done"
                              onClick={() => setAddressFieldsOpen(false)}
                            >
                              Valmis
                            </button>
                          )}
                        </div>
                        <div className="payment-field">
                          <label htmlFor="delivery-street">Katuosoite</label>
                          <input
                            id="delivery-street"
                            type="text"
                            autoComplete="address-line1"
                            placeholder="Esim. Metsurintie 27"
                            value={delivery.street}
                            onChange={updateDelivery('street')}
                          />
                          {detailsErrors.street && <span className="payment-field__error">{detailsErrors.street}</span>}
                        </div>
                        <div className="payment-field-row">
                          <div className="payment-field">
                            <label htmlFor="delivery-postal-code">Postinumero</label>
                            <input
                              id="delivery-postal-code"
                              type="text"
                              inputMode="numeric"
                              autoComplete="postal-code"
                              maxLength={5}
                              placeholder="70150"
                              value={delivery.postalCode}
                              onChange={updateDelivery('postalCode')}
                            />
                            {detailsErrors.postalCode && (
                              <span className="payment-field__error">{detailsErrors.postalCode}</span>
                            )}
                          </div>
                          <div className="payment-field">
                            <label htmlFor="delivery-city">Kaupunki</label>
                            <input
                              id="delivery-city"
                              type="text"
                              autoComplete="address-level2"
                              placeholder="Kuopio"
                              value={delivery.city}
                              onChange={updateDelivery('city')}
                            />
                            {detailsErrors.city && <span className="payment-field__error">{detailsErrors.city}</span>}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  // Noutopaikka selkeämmin (käyttäjän pyyntö 10.11.2026): ravintolan
                  // logo, nimi ja osoite sekä valmistumisen kellonaika (reittiohjeet pois 10.11.2026).
                  // Nouto samoina riveinä kuin toimitustiedot (käyttäjä: "liian random", 8.12.2026):
                  // ikoni vasemmalla, pieni otsikko ja arvo.
                  <div className="checkout-group">
                    <div className="checkout-group__row">
                      <Store className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                      <span className="checkout-group__field">
                        <span>Noutopaikka</span>
                        <span className="pickup-row__value">
                          {headerName(activeGroup.restaurantName)}
                          {activeRestaurant?.address ? ` · ${formatDisplayAddress(activeRestaurant.address)}` : ''}
                        </span>
                      </span>
                    </div>
                    {/* Noutoaika (käyttäjä 10.12.2026): yksi rivi kuten Noutopaikka, pieni
                        harmaa "Muuta" avaa Heti / Ajasta -valinnan ja rullan. */}
                    <div className="checkout-group__row pickup-time">
                      <Clock className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                      <span className="checkout-group__field">
                        <span>Noutoaika</span>
                        <span className="pickup-row__value">
                          {pickupTime === 'asap'
                            ? `Heti kun valmis · n. klo ${new Date(Date.now() + activePickupMinutes * 60_000).toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' })}`
                            : `Ajastettu · klo ${pickupTime}`}
                        </span>
                      </span>
                      {pickupSlots(activePickupMinutes).length > 0 && (
                        <button
                          type="button"
                          className="pickup-time__toggle"
                          aria-expanded={pickupOpen}
                          onClick={() => setPickupOpen((o) => !o)}
                        >
                          {pickupOpen ? 'Valmis' : 'Muuta'}
                        </button>
                      )}
                    </div>
                    {pickupOpen && (
                      <div className="pickup-time__panel">
                        <div className="pickup-time__seg" role="radiogroup" aria-label="Noutoaika">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={pickupTime === 'asap'}
                            className={pickupTime === 'asap' ? 'is-selected' : undefined}
                            onClick={() => setPickupTime('asap')}
                          >
                            Heti
                          </button>
                          <button
                            type="button"
                            role="radio"
                            aria-checked={pickupTime !== 'asap'}
                            className={pickupTime !== 'asap' ? 'is-selected' : undefined}
                            onClick={() => {
                              if (pickupTime === 'asap')
                                setPickupTime(pickupSlots(activePickupMinutes + 10)[0] ?? pickupSlots(activePickupMinutes)[0] ?? 'asap')
                            }}
                          >
                            Ajasta
                          </button>
                        </div>
                        {pickupTime !== 'asap' && (
                          <PickupWheel slots={pickupSlots(activePickupMinutes)} value={pickupTime} onChange={setPickupTime} />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Ravintola yhtenä rivinä, tuotteet aukeavat sen alle (v3, Uber-malli 24.12.2026). */}
              {restoSection()}

              {/* Yhteystiedot piiloon (käyttäjän pyyntö 8.12.2026): nimi ja puhelin tulevat
                  tililtä. Osio näkyy vain, jos jompikumpi puuttuu tai on virheellinen. */}
              {(!delivery.name?.trim() || !delivery.phone?.trim() || detailsErrors.name || detailsErrors.phone) && (
                <section className="checkout-section">
                  <div className="checkout-section__head">
                    <h2>Yhteystiedot</h2>
                  </div>
                  <div className="checkout-group">
                    <label className="checkout-group__row" htmlFor="delivery-name">
                      <User className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                      <span className="checkout-group__field">
                        <span>Nimi</span>
                        <input
                          id="delivery-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Etunimi Sukunimi"
                          value={delivery.name}
                          onChange={updateDelivery('name')}
                        />
                      </span>
                    </label>
  
                    <label className="checkout-group__row" htmlFor="delivery-phone">
                      <Phone className="checkout-group__icon" size={19} strokeWidth={1.8} aria-hidden="true" />
                      <span className="checkout-group__field">
                        <span>Puhelin</span>
                        <span className="checkout-group__phone">
                          {/* Suomen lippu numeron edessä (käyttäjän pyyntö 30.10.2026). */}
                          <svg className="checkout-group__flag" viewBox="0 0 18 11" aria-hidden="true">
                            <rect width="18" height="11" fill="#fff" />
                            <rect x="5" width="3" height="11" fill="#002f6c" />
                            <rect y="4" width="18" height="3" fill="#002f6c" />
                          </svg>
                          <span className="checkout-group__prefix">+358</span>
                          <input
                            id="delivery-phone"
                            type="tel"
                            autoComplete="tel"
                            placeholder="40 123 4567"
                            value={delivery.phone}
                            onChange={updateDelivery('phone')}
                          />
                        </span>
                      </span>
                    </label>
                  </div>
                  {detailsErrors.name && <span className="payment-field__error">{detailsErrors.name}</span>}
                  {detailsErrors.phone && <span className="payment-field__error">{detailsErrors.phone}</span>}
                </section>
              )}

              {/* Maksu (käyttäjän mallikuva 8.12.2026): maksutapa riveinä,
                  valitun alla veloitettava summa, ja koodikenttä suoraan näkyvissä. */}
              <section className="checkout-section checkout-paysection">
                <div className="checkout-section__head">
                  <h2>Maksu</h2>
                </div>
                {/* Maksutavat verkkokauppojen tapaan (käyttäjän pyyntö 10.12.2026):
                    kaikki vaihtoehdot näkyvissä valintapalloineen ja logoineen,
                    valitun alla lisätieto, ja alennuskoodi linkin takana. */}
                <div className="paylist" role="radiogroup" aria-label="Maksutapa">
                  {PAY_LIST.map((method) => {
                    const selected = method.key === quickPayMethod
                    return (
                      <button
                        type="button"
                        key={method.key}
                        role="radio"
                        aria-checked={selected}
                        className={`paylist__row${selected ? ' is-selected' : ''}`}
                        onClick={() => setQuickPayMethod(method.key)}
                      >
                        <span className="paylist__radio" aria-hidden="true" />
                        <span className="paylist__text">
                          {method.label}
                          {selected && <small>{method.note}</small>}
                        </span>
                        <span className="paylist__logos">{method.logos}</span>
                      </button>
                    )
                  })}
                </div>

                {promo ? (
                  <div className="checkout-code checkout-code--applied">
                    <Tag size={18} strokeWidth={1.9} aria-hidden="true" />
                    <span className="checkout-code__applied">
                      <strong>{promo.code}</strong> · {promoApplies ? promo.label : 'voimassa vain noudossa'}
                    </span>
                    <button type="button" className="checkout-code__btn" onClick={removePromo}>
                      Poista
                    </button>
                  </div>
                ) : promoOpen ? (
                  <div className="checkout-code">
                    <Tag size={18} strokeWidth={1.9} aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Alennus- tai lahjakorttikoodi"
                      aria-label="Alennuskoodi"
                      autoFocus
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          applyPromo(e)
                        }
                      }}
                    />
                    <button type="button" className="checkout-code__btn" disabled={!promoInput.trim()} onClick={applyPromo}>
                      Käytä
                    </button>
                    {/* Sulkee kentän takaisin linkiksi (käyttäjän pyyntö 10.12.2026). */}
                    <button
                      type="button"
                      className="checkout-code__close"
                      aria-label="Sulje alennuskoodi"
                      onClick={() => {
                        setPromoInput('')
                        setPromoOpen(false)
                      }}
                    >
                      <X size={16} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button type="button" className="paylist__promo" onClick={() => setPromoOpen(true)}>
                    <Tag size={19} strokeWidth={1.8} aria-hidden="true" />
                    <span>Lisää tarjouskoodi</span>
                    <ChevronRight className="paylist__promo-chevron" size={18} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
                {promoError && <span className="promo-code__error">{promoError}</span>}
              </section>

            </div>

            <aside className="checkout-summary">
              {/* Yhteenveto käyttäjän mallikuvan pohjalta (8.12.2026): iso otsikko,
                  maksujen selite, tuotteiden alkuperäinen hinta yliviivattuna
                  alennuksessa, käytetyt tarjoukset omana kohtanaan ja iso
                  kokonaissumma. */}
              <h2>Yhteenveto</h2>
              <div className="checkout-summary__rows">
                <div className="order-summary__row">
                  <span>Tuotteet yhteensä</span>
                  <span>
                    {promoApplies && <s className="order-summary__was">{formatPrice(activeSubtotal)}</s>}
                    {formatPrice(promoApplies ? activeSubtotal - discountCents : activeSubtotal)}
                  </span>
                </div>
                <div className="order-summary__row">
                  <span>Kuljetus{isDeliveryOrder ? deliveryDistanceLabel : ''}</span>
                  <span>{isDeliveryOrder ? DELIVERY_PRICE_RANGE : 'Ei toimitusta'}</span>
                </div>
                {premiumNow > 0 && (
                  <div className="order-summary__row">
                    <span>Premium-kuljetus</span>
                    <span>{formatPrice(premiumNow)}</span>
                  </div>
                )}
                {serviceFee > 0 && (
                  <div className="order-summary__row">
                    <span>Palvelumaksu</span>
                    <span>{formatPrice(serviceFee)}</span>
                  </div>
                )}
              </div>

              {promoApplies && (
                <div className="checkout-summary__offers">
                  <div className="order-summary__row">
                    <span>Käytetyt tarjoukset</span>
                    <span>−{formatPrice(discountCents)}</span>
                  </div>
                  <small>
                    {promo.code} · {promo.label}
                  </small>
                </div>
              )}

              {/* Toimitushinta neuvotellaan maksun jälkeen (käyttäjä 23.12.2026). */}
              {isDeliveryOrder && (
                <div className="checkout-bidnote">
                  <Truck size={18} strokeWidth={2} aria-hidden="true" />
                  <span>
                    <strong>Toimitushinnasta sovitaan maksun jälkeen</strong>
                    <small>Kuljettajat tekevät tarjouksia. Hyväksy tai tee vastatarjous.</small>
                  </span>
                </div>
              )}

              <div className="checkout-summary__total">
                <div>
                  <span>Kokonaissumma</span>
                  <small>sis. ALV{isDeliveryOrder ? ' · kuljetus sovitaan erikseen' : ''}</small>
                </div>
                <strong>{formatPrice(totalNow)}</strong>
              </div>

              {payError && <p className="checkout-notice">{payError}</p>}
              {hasDetailsErrors && <p className="checkout-notice">Täydennä puuttuvat tiedot ennen maksamista.</p>}

              {/* Puhelimella palkki on kiinni näytön alareunassa. Nappi vaihtuu
                  maksutavan mukaan: Google Pay, Apple Pay tai "Maksa · summa". */}
              <div className="checkout-paybar">
                {payButton()}
              </div>
            </aside>
          </div>
        )}

        {onCardPage && phoneCheckout && (
          <PhoneCardPayment
            restaurantName={activeGroup.restaurantName}
            intent={paymentIntent}
            isDelivery={isDeliveryOrder}
            distanceLabel={deliveryDistanceLabel}
            busy={step === 'processing'}
            error={payError || (activeRestaurantClosed ? `${activeGroup.restaurantName} on juuri nyt kiinni, joten tilausta ei voi lähettää.` : '')}
            note={cardNote()}
            payButton={cardPayButton()}
            onBack={leaveCardPage}
          >
            {cardFields()}
          </PhoneCardPayment>
        )}

        {onCardPage && !phoneCheckout && (
          // Maksusivu samassa ilmeessä kuin kassa (kokonaan uusittu 26.12.2026).
          <div className="checkout checkout--v2 checkout--v3 checkout--pay">
            <div className="checkout__main">
              <div className="checkout-topbar3">
                <button
                  type="button"
                  className="checkout-topbar3__back"
                  aria-label="Takaisin kassalle"
                  disabled={step === 'processing'}
                  onClick={leaveCardPage}
                >
                  <X size={20} strokeWidth={2.2} aria-hidden="true" />
                </button>
                <h1 className="checkout-topbar3__title">Maksukortti</h1>
              </div>
              <h1 className="checkout-bigtitle">Maksukortti</h1>

              {(payError || activeRestaurantClosed) && (
                <p className="card-form__error card-form__error--main" role="alert">
                  {payError || `${activeGroup.restaurantName} on juuri nyt kiinni, joten tilausta ei voi lähettää.`}
                </p>
              )}

              {cardFields()}

              {/* Varaus on suurempi kuin loppusumma: backend varaa myös suurimman
                  mahdollisen kuljetushinnan (payments.js, authorizedCents). */}
              <p className="card-form__note">
                {cardNote()}
              </p>
            </div>

            <aside className="checkout-summary">
              <h2>Yhteenveto</h2>
              <p className="pay-summary__restaurant">{activeGroup.restaurantName}</p>
              <div className="checkout-summary__rows">
                {activeGroup.lines.map((line) => (
                  <div className="order-summary__row" key={line.item.id + (line.optionsKey ?? '')}>
                    <span>
                      {line.quantity} × {line.item.name}
                      {line.selectedOptions?.length > 0 && (
                        <small className="pay-summary__options">{line.selectedOptions.map((o) => o.name).join(', ')}</small>
                      )}
                    </span>
                    <span>{formatPrice(line.quantity * lineUnitPriceCents(line))}</span>
                  </div>
                ))}
                {paymentIntent.serviceFeeCents > 0 && (
                  <div className="order-summary__row">
                    <span>Palvelumaksu</span>
                    <span>{formatPrice(paymentIntent.serviceFeeCents)}</span>
                  </div>
                )}
                {paymentIntent.discountCents > 0 && (
                  <div className="order-summary__row">
                    <span>Alennus ({paymentIntent.promoCode})</span>
                    <span>−{formatPrice(paymentIntent.discountCents)}</span>
                  </div>
                )}
                {paymentIntent.premiumFeeCents > 0 && (
                  <div className="order-summary__row">
                    <span>Premium-kuljetus</span>
                    <span>{formatPrice(paymentIntent.premiumFeeCents)}</span>
                  </div>
                )}
                <div className="order-summary__row">
                  <span>{isDeliveryOrder ? `Kuljetus${deliveryDistanceLabel}` : 'Nouto'}</span>
                  <span>{isDeliveryOrder ? 'Sovitaan maksun jälkeen' : formatPrice(0)}</span>
                </div>
              </div>

              <div className="checkout-summary__total">
                <div>
                  <span>Kokonaissumma</span>
                  <small>sis. ALV{isDeliveryOrder ? ' · kuljetus sovitaan erikseen' : ''}</small>
                </div>
                <strong>{formatPrice(paymentIntent.totalCents + (paymentIntent.premiumFeeCents ?? 0))}</strong>
              </div>

              <div className="checkout-paybar">
                {cardPayButton()}
              </div>
            </aside>
          </div>
        )}

        {/* Tilauksen jälkeen pelkkä vahvistus (käyttäjän toive) - seuranta
            löytyy etusivun "Seuraa tilausta" -kuplasta. */}
        {step === 'success' && order && order.status === 'awaiting_courier' && (
          // Kuljettajan valinta listana (käyttäjä 29.12.2026). ✕ vie etusivulle,
          // tilausta voi seurata etusivun Seuraa tilausta -kuplasta.
          <div className="offers-page">
            <CourierOffers
              orderId={order.id}
              details={order}
              onClose={() => navigate('/ravintolat')}
              extra={
                remainingGroups.length > 0 && (
                  <div className="offers__extra">
                    {remainingGroups.map((group) => (
                      <button key={group.restaurantId} type="button" onClick={() => resumeCheckout(group.restaurantId)}>
                        Tilaa vielä: {group.restaurantName} ({groupCount(group)} tuotetta)
                        <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )
              }
              doneAction={
                <Link to="/ravintolat" className="offers__cta">
                  Etusivulle
                </Link>
              }
            />
          </div>
        )}

        {step === 'success' && order && order.status !== 'awaiting_courier' && (
          <div className="cart-empty order-done">
            {(
              <>
                <div className="cart-empty__icon order-done__icon">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="m5 10.5 3.2 3.2L15 7"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h1>Tilaus tehty</h1>
                <p>Kiitos! Tilausta voit seurata etusivun alareunasta.</p>
              </>
            )}
            {/* Tilauksen tiedot riveinä (käyttäjän pyyntö 1.11.2026: selkeä
                sovellusnäkymä). */}
            <dl className="order-done__facts">
              <div>
                <dt>Tilausnumero</dt>
                <dd>{order.order_number}</dd>
              </div>
              <div>
                <dt>Summa</dt>
                <dd>{formatPrice(order.total_cents)}</dd>
              </div>
              {orderArrival && (
                <div>
                  <dt>{order.delivery_method === 'delivery' ? 'Perillä' : 'Noudettavissa'}</dt>
                  <dd>noin klo {orderArrival}</dd>
                </div>
              )}
            </dl>

            {remainingGroups.length > 0 && (
              <div className="order-success__more">
                <p>Korissasi on vielä tilaamattomia tuotteita:</p>
                {remainingGroups.map((group) => (
                  <button
                    key={group.restaurantId}
                    type="button"
                    className="order-success__more-btn"
                    onClick={() => resumeCheckout(group.restaurantId)}
                  >
                    Tilaa {group.restaurantName} ({groupCount(group)} tuotetta) →
                  </button>
                ))}
              </div>
            )}

            <Link to="/ravintolat" className="cart-empty__cta order-done__home">
              Takaisin etusivulle
            </Link>
          </div>
        )}
        {payAnim && <PaySuccessOverlay phase={payAnim.phase} method={payAnim.method} amountCents={payAnim.amountCents} />}
      </main>
    </div>
  )
}

export default Cart
