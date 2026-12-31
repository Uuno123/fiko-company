import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, ChevronRight, Clock, Heart, LayoutGrid, LayoutPanelTop, Plus, Rows3, Search, ReceiptText, Truck, User, X } from 'lucide-react'
import RestaurantInfoSheet from '../components/RestaurantInfoSheet.jsx'
import { ScoreSmiley } from '../components/Smiley.jsx'
import { MCDONALDS_BANNER, MCDONALDS_ID } from '../lib/mcdonaldsImage.js'
import { formatStars } from '../lib/score.js'
import { brandLogoFor } from '../lib/brandLogos.js'
import Header from '../components/Header.jsx'
import MainHeader from '../components/MainHeader.jsx'
import Footer from '../components/Footer.jsx'
import Skeleton from '../components/Skeleton.jsx'
import RestaurantAvatarPlaceholder from '../components/RestaurantAvatarPlaceholder.jsx'
import MenuSearch, { matchesMenuQuery } from '../components/MenuSearch.jsx'
import { OPEN_CART_EVENT } from '../components/CartLink.jsx'
import ReviewsModal from '../components/ReviewsModal.jsx'
import { getRestaurantById } from '../lib/api.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { addFavorite, isRestaurantFavorited, removeFavorite } from '../lib/favorites.js'
import { useCart } from '../lib/CartContext.jsx'
import { formatEta, serviceFeeFor } from '../lib/delivery.js'
import { splitAddress, customerInitials, formatDisplayAddress, formatPrice, headerName, restaurantTitle } from '../lib/format.js'
import { useOrderMode } from '../lib/orderMode.js'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { MCDONALDS_DEMO_MENU } from '../lib/demoRestaurants.js'
import { getDemoReviews, reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import { getTodayHours, formatHoursRange } from '../lib/openingHours.js'
import {
  getOptionGroups,
  getDefaultSelection,
  isGroupValid,
  areAllGroupsValid,
  computeTotalDeltaCents,
  buildSelectedOptionsPayload,
  groupHint,
  noteOption,
  NOTE_MAX,
} from '../lib/menuOptions.js'
import { dealPriceCents } from '../lib/dailyDeals.js'
import DealPrice from '../components/DealPrice.jsx'
import './RestaurantPage.css'

// TILAPÄINEN: sama id:t kuin supabase/migrations/0039_remove_burger_talli_placeholder_items.sql -
// piilotetaan täältä heti esikatselua varten kunnes käyttäjä ajaa migraation Supabasessa.
// Poista tämä kun rivit on oikeasti poistettu tietokannasta.
const TEMP_HIDDEN_MENU_ITEM_IDS = new Set([
  '6323dff7-216d-4c58-942c-e0ff3ae0f0b1', // Fiko Cheeseburger
  '93ef890b-f052-4642-af0f-5367f4ede37d', // Bacon Burger
])

// TILAPÄINEN: sama sisältö kuin supabase/migrations/0038_add_burger_talli_mcdonalds_items.sql,
// näytetään täältä heti esikatselua varten kunnes käyttäjä ajaa migraation Supabasessa.
// Poista tämä kun oikeat rivit ovat tietokannassa (muuten tuotteet näkyvät kahteen kertaan).
// Esittelyravintolalla (lib/demoRestaurants.js) samat tuotteet ovat jo omana menuna.
const TEMP_EXTRA_MENU_ITEMS = MCDONALDS_DEMO_MENU

// Lisukkeet viimeiseksi aina, muut kategoriat säilyttävät datan oman järjestyksen -
// sivulliset kuuluvat pääruokien jälkeen, ei niiden sekaan.
// TILAPÄINEN, vain designia varten (käyttäjän pyyntö 30.10.2026): kategoriarivin
// lopussa malli-kategorioita, joilla ei ole tuotteita eikä toimintoa. Poista kun
// ruokalistalla on oikeasti näin monta osiota.
const TEMP_DESIGN_TABS = ['Kana', 'Lisukkeet', 'Juomat', 'Jälkiruoat', 'Aamiainen', 'Lasten ateriat']

function groupByCategory(items) {
  const groups = new Map()
  for (const item of items) {
    const key = item.category || 'Ruokalista'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  return Array.from(groups.entries()).sort(([a], [b]) => {
    if (a === 'Lisukkeet') return 1
    if (b === 'Lisukkeet') return -1
    return 0
  })
}

function categoryId(category) {
  return 'menu-' + category.toLowerCase().replace(/\s+/g, '-')
}

// Osion yläreunan etäisyys ikkunan yläreunasta, kun osioon on vieritetty:
// header (--site-header-height) + kiinnittyvä välilehtirivi + pieni väli.
// Sama luku on RestaurantPage.css:n .menu-section scroll-margin-topissa.
const SECTION_OFFSET_PX = 136

// Fikolla ei ole vielä oikeaa arvostelujärjestelmää (ei arvostelutaulua tietokannassa) -
// tämä on visuaalinen placeholder käyttäjän hyväksymänä ("lisää visuaalinen placeholder"),
// korvataan oikealla arvostelutiedolla kun arvostelut joskus rakennetaan. Deterministinen
// ravintolan id:stä, jotta luku ei vaihdu joka renderöinnillä eikä ole sama joka ravintolalla.


// Sama raja kuin RestaurantPage.css:n Wolt-tyylisellä mobiiliasettelulla (780px).
const COMPACT_QUERY = '(max-width: 780px)'

// Ruokalistan näkymä puhelimella (käyttäjä 24.12.2026): leveä kortti ja neliöt
// (oletus), pelkät neliökortit tai kaikki vaakariveinä. Valinta muistetaan.
const MENU_VIEWS = [
  { id: 'mixed', label: 'Tavallinen näkymä', Icon: LayoutPanelTop },
  { id: 'cards', label: 'Pelkät kortit', Icon: LayoutGrid },
  { id: 'rows', label: 'Vaakarivit', Icon: Rows3 },
]
const MENU_VIEW_KEY = 'delivo-menu-view'

function readMenuView() {
  try {
    const saved = localStorage.getItem(MENU_VIEW_KEY)
    return MENU_VIEWS.some((view) => view.id === saved) ? saved : 'mixed'
  } catch {
    return 'mixed'
  }
}

// Leveä kortti: vaakariveissä kaikki, tavallisessa osion ensimmäinen ja viimeinen,
// jos se jäisi yksin riville.
function isWideCard(view, index, count) {
  if (view === 'rows') return true
  return view === 'mixed' && (index === 0 || (index === count - 1 && index % 2 === 1))
}

function useCompactLayout() {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches)
  useEffect(() => {
    const mql = window.matchMedia(COMPACT_QUERY)
    const update = (event) => setCompact(event.matches)
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])
  return compact
}

const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1)

function RestaurantPage() {
  const { id } = useParams()
  const cart = useCart()
  // Kapealla näytöllä sivu on Woltin/Uber Eatsin mallinen: kuva reunasta reunaan
  // ylhäällä ja header läpinäkyvänä sen päällä (variant="overlay"), kunnes
  // vieritetään - silloin header muuttuu valkoiseksi.
  const compactLayout = useCompactLayout()
  const [orderMode] = useOrderMode()
  const deliveryAddress = useDeliveryAddress()
  // Katu ja kaupunki ilman postinumeroa, jotta mahtuu kapeaankin yläpalkkiin.
  const addressLine = deliveryAddress ? splitAddress(deliveryAddress.full) : null
  const shortAddress = addressLine
    ? [addressLine.street || deliveryAddress.label, addressLine.city].filter(Boolean).join(', ')
    : ''
  const pickup = orderMode === 'pickup'
  const [restaurant, setRestaurant] = useState(null)
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [activeCategory, setActiveCategory] = useState(null)
  const [selectedItem, setSelectedItem] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [optionSelections, setOptionSelections] = useState({})
  const [itemNote, setItemNote] = useState('')
  const [justAdded, setJustAdded] = useState(false)
  const [addPulse, setAddPulse] = useState(false)
  const { customer, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isFavorite, setIsFavorite] = useState(false)
  const [menuSearchOpen, setMenuSearchOpen] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const closeMenuSearch = useCallback(() => setMenuSearchOpen(false), [])
  const [reviewsOpen, setReviewsOpen] = useState(false)
  const closeReviews = useCallback(() => setReviewsOpen(false), [])
  // Työpöydän hakukenttä suodattaa ruokalistaa suoraan sivulla (Woltin
  // verkkosivun malli). Mobiilissa haku on oma koko ruudun näkymänsä
  // (MenuSearch), joten kenttä ja sen suodatus nollataan kapealle siirryttäessä.
  const [menuQuery, setMenuQuery] = useState('')
  useEffect(() => {
    if (compactLayout) setMenuQuery('')
  }, [compactLayout])

  // Suosikkitila tietokannasta (customer_favorites). Myös esittelyravintola on
  // tietokannassa (migraatio 0043), joten sekin tallentuu suosikiksi.
  useEffect(() => {
    setIsFavorite(false)
    if (!customer?.id || !restaurant) return undefined
    let cancelled = false
    isRestaurantFavorited(customer.id, restaurant.id).then((favorited) => {
      if (!cancelled) setIsFavorite(favorited)
    })
    return () => {
      cancelled = true
    }
  }, [customer?.id, restaurant])

  async function toggleFavorite() {
    if (!customer?.id) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    const next = !isFavorite
    setIsFavorite(next)
    const ok = next ? await addFavorite(customer.id, restaurant.id) : await removeFavorite(customer.id, restaurant.id)
    if (!ok) setIsFavorite(!next)
  }

  // TILAPÄINEN yhdistelmä oikean datan ja TEMP_EXTRA_MENU_ITEMS-esikatselurivien
  // välillä - katso kommentti vakion määrittelyn kohdalla.
  const allMenuItems = useMemo(
    () => [
      ...(restaurant?.menu_items ?? []).filter((item) => !TEMP_HIDDEN_MENU_ITEM_IDS.has(item.id)),
      ...(restaurant?.isDemo ? [] : TEMP_EXTRA_MENU_ITEMS),
    ],
    [restaurant],
  )


  const todayHoursLabel = useMemo(
    () => formatHoursRange(getTodayHours(restaurant?.opening_hours)),
    [restaurant],
  )

  const restaurantClosed = restaurant?.is_open === false

  // Aukiolorivi (käyttäjän pyyntö 9.11.2026): "Avoinna · sulkeutuu klo 21.00"
  // tai "Suljettu · avautuu klo 11.00" tämän päivän aukioloajoista.
  const hoursStatus = useMemo(() => {
    const hours = getTodayHours(restaurant?.opening_hours)
    const valid = hours && !hours.closed && hours.open && hours.close
    const fi = (t) => t.replace(':', '.')
    if (restaurant?.is_open === false) {
      const now = new Date()
      const nowHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      return { closed: true, text: valid && nowHm < hours.open ? `avautuu klo ${fi(hours.open)}` : null }
    }
    if (!valid) return null
    return { closed: false, text: `sulkeutuu klo ${fi(hours.close)}` }
  }, [restaurant])

  const selectedItemGroups = useMemo(() => getOptionGroups(selectedItem ?? {}), [selectedItem])
  const optionsDeltaCents = useMemo(
    () => computeTotalDeltaCents(selectedItemGroups, optionSelections),
    [selectedItemGroups, optionSelections],
  )
  const optionsValid = useMemo(
    () => areAllGroupsValid(selectedItemGroups, optionSelections),
    [selectedItemGroups, optionSelections],
  )


  const visibleMenuItems = menuQuery.trim()
    ? allMenuItems.filter((item) => matchesMenuQuery(item, menuQuery))
    : allMenuItems
  const groupedMenu = groupByCategory(visibleMenuItems)
  // Arvostelut: esittelyravintolalla esimerkit ja keksitty määrä
  // (lib/demoReviews.js), oikealla ravintolalla tietokannan arvosana ja määrä
  // (migraatio 0054) - arvosana näytetään vasta, kun arvosteluja on.
  const demoReviews = restaurant ? getDemoReviews(restaurant.id) : []
  const reviewTotal = restaurant?.review_count ?? 0
  const shownRating = demoReviews.length > 0 || reviewTotal > 0 ? (restaurant?.rating ?? null) : null
  // Sama määrä kuin etusivun kortissa (käyttäjä 23.12.2026).
  const reviewCountShort = restaurant ? roundedReviewCount(reviewCountFor(restaurant)) : '0'
  const reviewCountLabel = `${reviewCountShort} ${reviewCountShort === '1' ? 'arvio' : 'arviota'}`
  // Ennen ensimmäistä vieritystä korostetaan ensimmäinen osio.
  const shownCategory = activeCategory ?? groupedMenu[0]?.[0] ?? null
  // Ketjun logo puhelimen yläosan pyöreään logoon (lib/brandLogos.js).
  const brand = restaurant ? brandLogoFor(restaurant.name) : null
  // Suosituimmat tuotteet puhelimen vaakarivinä: ruokalistan ensimmäiset
  // saatavilla olevat kuvalliset tuotteet. Kolmella ensimmäisellä pilleri "#1 suosittu" (käyttäjä 30.12.2026).
  // ESIMERKKI: järjestys laskettava oikeista tykkäyksistä tai tilauksista ennen julkaisua.
  const featuredItems = allMenuItems.filter((item) => item.is_available !== false && item.image_url).slice(0, 8)
  const tabsRef = useRef(null)
  // Onko osiorivillä vieritettävää vasemmalle/oikealle (häivytys ja nuoli).
  const [tabsOverflow, setTabsOverflow] = useState({ left: false, right: false })
  const updateTabsOverflow = useCallback(() => {
    const nav = tabsRef.current
    if (!nav) return
    const left = nav.scrollLeft > 4
    const right = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4
    setTabsOverflow((current) => (current.left === left && current.right === right ? current : { left, right }))
  }, [])
  const menuCategoryCount = groupedMenu.length
  // Ravintolan nimi yläpalkkiin, kun iso nimi on vierinyt sen alle (käyttäjä 25.12.2026).
  const nameRef = useRef(null)
  const [nameHidden, setNameHidden] = useState(false)
  useEffect(() => {
    if (!compactLayout) return undefined
    // Paikka lasketaan joka vierityksellä: IntersectionObserver ei huomannut hyppyä
    // ylös matalassa ikkunassa, ja nimi jäi kuvan päälle (30.12.2026).
    const update = () => {
      const el = nameRef.current
      setNameHidden(Boolean(el) && window.scrollY > 40 && el.getBoundingClientRect().bottom <= 56)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [compactLayout, restaurant?.id])
  const [menuView, setMenuView] = useState(readMenuView)
  function changeMenuView(next) {
    setMenuView(next)
    try {
      localStorage.setItem(MENU_VIEW_KEY, next)
    } catch {
      // Selain voi estää tallennuksen: valinta toimii silti tällä sivulla.
    }
  }
  // Valitun kategorian alle liukuva musta viiva (käyttäjän valinta 30.10.2026):
  // sijainti mitataan aktiivisesta napista, viiva vierii rivin mukana.
  const [tabIndicator, setTabIndicator] = useState(null)
  useLayoutEffect(() => {
    function measure() {
      const active = tabsRef.current?.querySelector('[aria-current="true"]')
      setTabIndicator(active ? { left: active.offsetLeft, width: active.offsetWidth } : null)
    }
    measure()
    // Mitataan uudelleen, kun fontit ovat latautuneet: Nunito muuttaa nappien
    // leveyttä, ja ennen latausta mitattu viiva jäi väärään kohtaan (4.11.2026).
    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) measure()
    })
    window.addEventListener('resize', measure)
    return () => {
      cancelled = true
      window.removeEventListener('resize', measure)
    }
  }, [shownCategory, menuCategoryCount, status])

  useEffect(() => {
    if (status !== 'ready') return undefined
    const frame = requestAnimationFrame(updateTabsOverflow)
    window.addEventListener('resize', updateTabsOverflow)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', updateTabsOverflow)
    }
  }, [status, menuCategoryCount, updateTabsOverflow])

  // Sivuttain vieritettävällä kategoriarivillä aktiivinen kategoria siirtyy
  // keskelle näkyviin (vain rivi vierii, ei sivu).
  useEffect(() => {
    const nav = tabsRef.current
    const active = nav?.querySelector('[aria-current="true"]')
    if (!active) return
    const left = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
    nav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [shownCategory])
  // Yksi aika aikavälin sijaan, kuten korteissa (käyttäjä 14.12.2026).
  // Noudossa näytetään, milloin ruoka on valmis (sama kuin ravintolakorteissa).
  const pickupMinutes = restaurant?.pickup_estimate_minutes
  const modeTimes = {
    delivery: formatEta(pickupMinutes),
    pickup: pickupMinutes ? `${pickupMinutes} min` : null,
  }
  const etaRange = modeTimes[orderMode]

  // Korostaa välilehden sen osion mukaan, jonka kohdalla ollaan: viimeinen osio,
  // jonka yläreuna on ohittanut headerin ja välilehtirivin.
  useEffect(() => {
    if (status !== 'ready') return undefined
    function updateActive() {
      let current = null
      document.querySelectorAll('.menu-section').forEach((section) => {
        if (section.getBoundingClientRect().top <= SECTION_OFFSET_PX + 24) current = section.dataset.category
      })
      setActiveCategory(current)
    }
    window.addEventListener('scroll', updateActive, { passive: true })
    return () => window.removeEventListener('scroll', updateActive)
  }, [status])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')

    getRestaurantById(id)
      .then((data) => {
        if (cancelled) return
        setRestaurant(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setErrorMessage(err.message)
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [id])


  useEffect(() => {
    if (!selectedItem) return undefined
    document.body.style.overflow = 'hidden'
    function handleKeyDown(e) {
      if (e.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [selectedItem])

  useEffect(() => {
    if (!justAdded) return undefined
    const timer = setTimeout(() => closeModal(), 700)
    return () => clearTimeout(timer)
  }, [justAdded])

  function scrollToCategory(category) {
    setActiveCategory(category)
    document.getElementById(categoryId(category))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openItem(item) {
    setSelectedItem(item)
    setQuantity(1)
    setItemNote('')
    setJustAdded(false)
    const groups = getOptionGroups(item)
    const initial = {}
    groups.forEach((group) => {
      initial[group.id] = getDefaultSelection(group)
    })
    setOptionSelections(initial)
  }

  function closeModal() {
    setSelectedItem(null)
    setJustAdded(false)
  }

  function toggleOption(group, optionId) {
    setOptionSelections((current) => {
      const selected = current[group.id] ?? []
      if (group.selection_type === 'single') {
        const next = selected[0] === optionId && group.min_selections === 0 ? [] : [optionId]
        return { ...current, [group.id]: next }
      }
      const max = group.max_selections ?? Infinity
      if (selected.includes(optionId)) {
        return { ...current, [group.id]: selected.filter((id) => id !== optionId) }
      }
      if (selected.length >= max) return current
      return { ...current, [group.id]: [...selected, optionId] }
    })
  }

  function addSelectedToCart() {
    if (selectedItem.is_available === false || restaurant.is_open === false || !optionsValid) return
    const selectedOptions = [...buildSelectedOptionsPayload(selectedItemGroups, optionSelections), ...noteOption(itemNote)]
    // Päivän tarjous alentaa perushintaa; backend laskee saman (payments.js).
    const unitPriceCents = dealPriceCents(selectedItem) + optionsDeltaCents
    const firstItem = cart.count === 0
    cart.addItem(restaurant, selectedItem, quantity, { selectedOptions, unitPriceCents })
    // Ei "Lisätty ostoskoriin" -tekstiä (15.11.2026): nappi tekee pienen
    // painalluksen ja kiillon, teksti pysyy samana, ja ikkuna sulkeutuu.
    setAddPulse(true)
    setTimeout(() => {
      setAddPulse(false)
      closeModal()
      // Ensimmäinen tuote tyhjään koriin avaa ostoskorin, seuraavat jättävät
      // ruokalistalle (käyttäjä 29.12.2026).
      if (firstItem) window.dispatchEvent(new Event(OPEN_CART_EVENT, { cancelable: true }))
    }, 380)
  }

  function handleCardKeyDown(e, item) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      openItem(item)
    }
  }

  // Sydän: vain työpöydällä, tietojen tasolla hakukentän vieressä.
  const favoriteButton = (
    <button
      type="button"
      className={`site-header__round-btn${isFavorite ? ' is-active' : ''}`}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? 'Poista suosikeista' : 'Lisää suosikkeihin'}
      onClick={toggleFavorite}
    >
      <Heart size={18} strokeWidth={2} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )

  return (
    <div className="page page--restaurant">
      {/* Isolla näytöllä sama header kuin etusivulla (käyttäjän pyyntö
          13.11.2026), puhelimella entinen kuvan päällä oleva header. */}
      {compactLayout ? (
        <Header
          // Takaisin-nuoli lasitaustalla, ei logoa (käyttäjä 30.12.2026).
          back
          title={nameHidden ? headerName(restaurant?.name) : ''}
          variant={compactLayout ? 'overlay' : undefined}
          // Kapealla näytöllä haku headerissa tilivalikon tilalla. Työpöydällä ne ovat ravintolan tietojen tasolla oikealla
          // (hakukenttä + sydän), ja headerissa on tilivalikko.
          actions={
            compactLayout && restaurant ? (
              <div className="site-header__round-actions">
                {/* Osoite nuolen ja haun välissä ilman neulaa (käyttäjä 30.12.2026).
                    Vieritettäessä paikalle tulee ravintolan nimi. */}
                {!nameHidden && (
                  <button
                    type="button"
                    className="restaurant-address"
                    aria-haspopup="dialog"
                    aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
                    onClick={openAddressPicker}
                  >
                    <span className="restaurant-address__text">{shortAddress || 'Lisää toimitusosoite'}</span>
                    <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                )}
                {/* Kuvan päällä haku ja käyttäjä, ei sydäntä (käyttäjä 30.12.2026).
                    Vieritettäessä nuoli, nimi ja haku (käyttäjä 29.12.2026). */}
                <button
                  type="button"
                  className="site-header__round-btn site-header__round-btn--glass"
                  aria-label="Hae ruokalistasta"
                  onClick={() => setMenuSearchOpen(true)}
                >
                  <Search size={18} strokeWidth={2} aria-hidden="true" />
                </button>
                {!nameHidden &&
                  (isAuthenticated ? (
                    <Link
                      to="/asetukset"
                      className="site-header__round-btn site-header__round-btn--avatar"
                      aria-label="Oma tili"
                    >
                      {customerInitials(customer)}
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      state={{ from: `/ravintola/${restaurant.id}` }}
                      className="site-header__round-btn site-header__round-btn--glass"
                      aria-label="Kirjaudu"
                    >
                      <User size={18} strokeWidth={2} aria-hidden="true" />
                    </Link>
                  ))}
              </div>
            ) : undefined
          }
          hideAccount={compactLayout}
          cart={
            cart.count > 0
              ? {
                  count: cart.count,
                  totalCents: cart.totalCents,
                  groups: cart.groups,
                  onClear: cart.clear,
                  onClearRestaurant: cart.clearRestaurant,
                  formatPrice,
                }
              : null
          }
        />
      ) : (
        <MainHeader />
      )}

      <main className="restaurant-page">
        {status === 'loading' && <Skeleton variant="restaurant" label="Ladataan ravintolaa" />}
        {status === 'error' && (
          <p className="state-message state-message--error">Ravintolaa ei löytynyt: {errorMessage}</p>
        )}

        {status === 'ready' && restaurant && (
          <article className="restaurant-detail">
            {/* Woltin / Uber Eatsin malli: ravintolan kuva tämän osion yläosassa
                (CSS-muuttuja --restaurant-banner, ::before-kerros), nimi ja tiedot
                sen alla. Työpöydällä hakukenttä ja sydän tietojen oikealla puolella,
                mobiilissa headerissa. */}
            <div
              className={`restaurant-info${restaurant.image_url ? ' restaurant-info--banner' : ''}`}
              style={restaurant.image_url ? { '--restaurant-banner': `url("${restaurant.image_url}")`, ...(restaurant.id === MCDONALDS_ID && MCDONALDS_BANNER) } : undefined}
            >
              {/* Käyttäjän mallikuvan mukaan (28.10.2026): nimi ja tiedot ikoneineen.
                  Työpöydällä tiedot yhdellä rivillä nimen alla, puhelimella allekkain
                  (kuva reunasta reunaan, alareuna häivytetty). Arvio avaa arvostelut. */}
              {/* Uber Eatsin mallikuvan mukaan (käyttäjän pyyntö 30.10.2026), sama
                  puhelimella ja työpöydällä: pyöreä logo kuvan alareunan päällä
                  vasemmalla, nimi ja tiedot sen alla. Arvio avaa arvostelut. */}
              <div className="restaurant-mhead">
                <span className={`restaurant-mhead__logo${brand ? ' has-image' : ''}`} aria-hidden="true">
                  {brand ? (
                    <img src={brand.logo} alt="" style={brand.pad ? { padding: Math.round(brand.pad * 0.7) } : undefined} />
                  ) : restaurant.logo_url ? (
                    <img src={restaurant.logo_url} alt="" />
                  ) : (
                    restaurant.name?.[0]
                  )}
                </span>
                <h1 className="restaurant-mhead__name" ref={nameRef}>
                  {restaurantTitle(restaurant.name)}
                  {/* Piste nimen perästä poistettu (käyttäjä 23.12.2026). */}
                </h1>
                {!compactLayout && (
                <p className="restaurant-mhead__meta">
                  {/* Arvostelut eivät aukea (käyttäjä 23.12.2026): vain arvosana ja määrä. */}
                  <span
                    className="restaurant-mhead__rating"
                    aria-label={
                      shownRating != null
                        ? `Arvostelut: ${formatStars(shownRating)} / 5, ${reviewCountLabel}`
                        : 'Arvostelut: ei vielä arvosteluja'
                    }
                  >
                    <ScoreSmiley rating={shownRating} size={15} />
                    {shownRating != null ? (
                      <>
                        <strong>{formatStars(shownRating)}</strong>
                        <span>({reviewCountShort})</span>
                      </>
                    ) : (
                      <span>Ei vielä arvioita</span>
                    )}
                  </span>
                </p>
                )}
                {!compactLayout && restaurant.address && (
                  <p className="restaurant-mhead__address">{formatDisplayAddress(restaurant.address)}</p>
                )}
                {!compactLayout && hoursStatus && (
                  <p className={`restaurant-mhead__hours${hoursStatus.closed ? ' is-closed' : ''}`}>
                    <strong>{hoursStatus.closed ? 'Suljettu' : 'Avoinna'}</strong>
                    {hoursStatus.text && <span>· {hoursStatus.text}</span>}
                  </p>
                )}
                {/* "Katso muut ...-ravintolat" -linkki poistettu (käyttäjä 23.12.2026). */}
                {/* Toimitusaika ja kuljetus yhtenä hillittynä rivinä (käyttäjän pyyntö
                    30.10.2026: ei Uber-laatikkoa eikä reittiviivaa). */}
                {compactLayout ? (
                  <>
                    {/* Bidropin oma yläosa (käyttäjä 27.12.2026): yksi tietorivi, aika ja
                        hinnan selite, haku ja sen vieressä tilaustapa (29.12.2026, demo 81). Loput "Ravintolan tiedot" -ikkunassa. */}
                    <p className="restaurant-top__line">
                      <span>
                        {shownRating != null ? (
                          <>
                            <strong>{formatStars(shownRating)}</strong>
                            <ScoreSmiley rating={shownRating} size={14} />({reviewCountShort})
                          </>
                        ) : (
                          'Uusi ravintola'
                        )}
                      </span>
                      {hoursStatus && (
                        <span className={hoursStatus.closed ? 'is-closed' : undefined}>
                          {hoursStatus.closed
                            ? ['Suljettu', hoursStatus.text].filter(Boolean).join(', ')
                            : upperFirst(hoursStatus.text || 'avoinna')}
                        </span>
                      )}
                    </p>
                    {/* Vain osoite: ei kategoriaa eikä matkaa (käyttäjä 30.12.2026). */}
                    {restaurant.address && (
                      <p className="restaurant-top__about">{formatDisplayAddress(restaurant.address)}</p>
                    )}
                    <div className="restaurant-top__links">
                      <button type="button" className="restaurant-top__info" onClick={() => setInfoOpen(true)}>
                        Ravintolan tiedot
                        <ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                      {/* Ei vielä toimintoa (käyttäjä 30.12.2026): sisältö tulee myöhemmin. */}
                      <button type="button" className="restaurant-top__info">
                        Myyjän tiedot
                        <ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="restaurant-top__note">
                      {etaRange && `${etaRange} · `}
                      {pickup ? (
                        'haet itse · ei palvelumaksua'
                      ) : restaurant.free_delivery ? (
                        <>
                          <strong>ilmainen toimitus</strong> · palvelumaksu {formatPrice(serviceFeeFor(orderMode))}
                        </>
                      ) : (
                        `sovit hinnan itse · palvelumaksu ${formatPrice(serviceFeeFor(orderMode))}`
                      )}
                    </p>
                  </>
                ) : (
                <p className="restaurant-mhead__delivery">
                  {etaRange && (
                    <span>
                      <Clock size={15} strokeWidth={2.2} aria-hidden="true" />
                      {etaRange}
                    </span>
                  )}
                  {restaurant.free_delivery && !pickup && (
                    <span className="is-free">
                      <Truck size={15} strokeWidth={2} aria-hidden="true" />
                      Ilmainen toimitus
                    </span>
                  )}
                  <span>
                    <ReceiptText size={15} strokeWidth={2} aria-hidden="true" />
                    {pickup ? 'Ei palvelumaksua' : `Palvelumaksu ${formatPrice(serviceFeeFor(orderMode))}`}
                  </span>
                </p>
                )}
              </div>

              {/* Työpöytä: hakukenttä ja sydän tietojen tasolla oikealla
                  (käyttäjän pyyntö). Mobiilissa ne ovat headerissa. */}
              {!compactLayout && (
                <div className="restaurant-info__tools">
                  <label className="restaurant-menu-search">
                    <Search size={18} strokeWidth={2} aria-hidden="true" />
                    <input
                      type="search"
                      value={menuQuery}
                      onChange={(e) => setMenuQuery(e.target.value)}
                      placeholder={`Hae ravintolasta ${restaurant.name}`}
                      aria-label="Hae ruokalistasta"
                    />
                    {menuQuery && (
                      <button
                        type="button"
                        className="restaurant-menu-search__clear"
                        aria-label="Tyhjennä haku"
                        onClick={() => setMenuQuery('')}
                      >
                        <X size={15} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    )}
                  </label>
                  {favoriteButton}
                </div>
              )}
            </div>

            {restaurantClosed && (
              <p className="restaurant-closed-notice">
                Ravintola on juuri nyt suljettu, eikä tilaaminen ole mahdollista.
                {todayHoursLabel ? ` Tänään avoinna ${todayHoursLabel}.` : ''}
              </p>
            )}

            {allMenuItems.length > 0 ? (
              <>
                {/* Suosituimmat tuotteet vaakarivinä ennen välilehtiä (Uber
                    Eatsin mallikuva, 30.10.2026). Napautus avaa tuotteen. */}
                {featuredItems.length > 0 && (
                  <section className="featured-items" aria-labelledby="featured-items-title">
                    <h2 id="featured-items-title" className="featured-items__title">
                      Suosituimmat
                    </h2>
                    <div className="featured-items__row">
                      {featuredItems.map((item, index) => (
                        <button type="button" key={item.id} className="featured-item" onClick={() => openItem(item)}>
                          <span className="featured-item__media">
                            <img src={item.image_url} alt="" loading="lazy" />
                            {index < 3 && <span className="featured-item__tag">#{index + 1} suosittu</span>}
                            <span className="featured-item__add" aria-hidden="true">
                              <Plus size={17} strokeWidth={2.5} />
                            </span>
                          </span>
                          <span className="featured-item__name">{item.name}</span>
                          <DealPrice item={item} className="featured-item__price" />
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Kääre: leveällä näytöllä välilehdet ja ruokalista asettuvat sivun
                    ruudukkoon (display: contents); puhelimella kääre ei vaikuta. */}
                <div className="restaurant-menu-layout">
                {/* Ruokalistan oikeat osiot sivuttain vieritettävänä rivinä - klikkaus
                    vierittää osioon, ja vieritys korostaa osion jossa ollaan.
                    Kiinnittyy headerin alle. Vain työpöydällä: puhelimelta poistettu
                    (käyttäjä 30.12.2026). */}
                {!compactLayout && (
                <div
                  className={`restaurant-menu-tabs-wrap${tabsOverflow.left ? ' can-scroll-left' : ''}${tabsOverflow.right ? ' can-scroll-right' : ''}`}
                >
                  <nav
                    className="restaurant-menu-tabs"
                    ref={tabsRef}
                    onScroll={updateTabsOverflow}
                    aria-label="Ruokalistan osiot"
                  >
                    {groupedMenu.map(([category]) => (
                      <button
                        type="button"
                        key={category}
                        aria-current={shownCategory === category ? 'true' : undefined}
                        className={`restaurant-menu-tabs__btn${shownCategory === category ? ' restaurant-menu-tabs__btn--active' : ''}`}
                        onClick={() => scrollToCategory(category)}
                      >
                        {category}
                      </button>
                    ))}
                    {!menuQuery.trim() &&
                      TEMP_DESIGN_TABS.filter((name) => !groupedMenu.some(([category]) => category === name)).map((name) => (
                        <button type="button" key={name} className="restaurant-menu-tabs__btn" tabIndex={-1}>
                          {name}
                        </button>
                      ))}
                    {tabIndicator && (
                      <span
                        className="restaurant-menu-tabs__indicator"
                        style={{ transform: `translateX(${tabIndicator.left}px)`, width: tabIndicator.width }}
                        aria-hidden="true"
                      />
                    )}
                  </nav>
                  {tabsOverflow.right && (
                    <button
                      type="button"
                      className="restaurant-menu-tabs__more"
                      aria-label="Näytä lisää osioita"
                      onClick={() => tabsRef.current?.scrollBy({ left: tabsRef.current.clientWidth * 0.6, behavior: 'smooth' })}
                    >
                      <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  )}
                </div>
                )}

                <div className={`menu menu--${menuView}`}>
                  {groupedMenu.length === 0 && (
                    <p className="menu-search-empty">Ei tuotteita haulle "{menuQuery.trim()}".</p>
                  )}
                  {groupedMenu.map(([category, items], sectionIndex) => (
                    <section className="menu-section" id={categoryId(category)} data-category={category} key={category}>
                      <div className="menu-section__head">
                        <h2 className="menu-section__title">{category}</h2>
                        {sectionIndex === 0 && compactLayout && (
                          <div className="menu-views" role="group" aria-label="Ruokalistan näkymä">
                            {MENU_VIEWS.map(({ id: viewId, label, Icon }) => (
                              <button
                                type="button"
                                key={viewId}
                                className="menu-views__btn"
                                aria-label={label}
                                aria-pressed={menuView === viewId}
                                onClick={() => changeMenuView(viewId)}
                              >
                                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <ul className="menu-grid">
                        {items.map((item, itemIndex) => (
                          <li key={item.id} className={isWideCard(menuView, itemIndex, items.length) ? 'is-wide' : undefined}>
                            <div
                              className={`menu-card${item.is_available === false ? ' menu-card--unavailable' : ''}`}
                              role="button"
                              tabIndex={0}
                              onClick={() => openItem(item)}
                              onKeyDown={(e) => handleCardKeyDown(e, item)}
                            >
                              <div className="menu-card__media-wrap">
                                <div className="menu-card__media">
                                  {item.image_url ? (
                                    <img src={item.image_url} alt={item.name} />
                                  ) : (
                                    <RestaurantAvatarPlaceholder name={item.name} size="thumb" />
                                  )}
                                </div>
                                {/* Woltin/Uber Eatsin "+" kuvan kulmassa. Koko rivi avaa
                                    tuotteen, joten merkki on pelkkä vihje eikä oma nappinsa. */}
                                {item.is_available !== false && (
                                  <span className="menu-card__add" aria-hidden="true">
                                    <Plus size={18} strokeWidth={2.4} />
                                  </span>
                                )}
                              </div>

                              <div className="menu-card__info">
                                <span className="menu-card__name">{item.name}</span>
                                {/* Tuotteiden hymiöt ja arvostelut poistettu (käyttäjän pyyntö 4.11.2026). */}
                                {item.description && (
                                  <span className="menu-card__description">{item.description}</span>
                                )}
                                {item.tags?.length > 0 && (
                                  <div className="menu-card__tag-list">
                                    {item.tags.slice(0, 3).map((tag) => (
                                      <span className="menu-card__tag-chip" key={tag}>
                                        {tag}
                                      </span>
                                    ))}
                                    {item.tags.length > 3 && (
                                      <span className="menu-card__tag-chip menu-card__tag-chip--more">
                                        +{item.tags.length - 3}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {item.is_available === false ? (
                                  <span className="menu-card__sold-out">Loppu valikoimasta</span>
                                ) : (
                                  <DealPrice item={item} className="menu-card__price" />
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
                </div>

              </>
            ) : (
              <div className="coming-soon">
                <p>Ruokalista tulossa pian.</p>
              </div>
            )}
          </article>
        )}
      </main>

      <Footer />

      {reviewsOpen && restaurant && (
        <ReviewsModal
          restaurantId={restaurant.id}
          restaurantName={restaurant.name}
          rating={shownRating}
          reviewCount={reviewCountLabel}
          demoReviews={demoReviews}
          onSummaryChange={({ rating, count }) =>
            setRestaurant((current) => ({ ...current, rating, review_count: count }))
          }
          onClose={closeReviews}
        />
      )}

      {infoOpen && restaurant && (
        <RestaurantInfoSheet restaurant={restaurant} times={modeTimes} onClose={() => setInfoOpen(false)} />
      )}

      {menuSearchOpen && restaurant && (
        <MenuSearch
          items={allMenuItems}
          restaurantName={restaurant.name}
          onPick={openItem}
          onClose={closeMenuSearch}
          modalOpen={Boolean(selectedItem)}
        />
      )}

      {selectedItem && (
        <div className="item-modal__backdrop" onClick={closeModal}>
          <div className="item-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="item-modal__close" aria-label="Sulje" onClick={closeModal}>
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>

            <div className="item-modal__media">
              {selectedItem.image_url ? (
                <img src={selectedItem.image_url} alt={selectedItem.name} />
              ) : (
                <RestaurantAvatarPlaceholder name={selectedItem.name} size="hero" />
              )}
            </div>

            <div className="item-modal__body">
              <h2>{selectedItem.name}</h2>
              {selectedItem.description && <p className="item-modal__description">{selectedItem.description}</p>}
              {selectedItem.tags?.length > 0 && (
                <div className="item-modal__tag-list">
                  {selectedItem.tags.map((tag) => (
                    <span className="item-modal__tag-chip" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              <p className="item-modal__price">
                <DealPrice item={selectedItem} className="item-modal__price-inner" />
              </p>

              {selectedItemGroups.map((group) => {
                const selected = optionSelections[group.id] ?? []
                const max = group.max_selections ?? Infinity
                return (
                  <div className="option-group" key={group.id}>
                    <div className="option-group__header">
                      <span className="option-group__name">{group.name}</span>
                      <span className="option-group__hint">
                        {groupHint(group)}
                      </span>
                    </div>
                    <div className="option-group__options">
                      {group.menu_item_options.map((option) => {
                        const isSelected = selected.includes(option.id)
                        const disabled =
                          !isSelected && group.selection_type === 'multi' && selected.length >= max
                        return (
                          <button
                            type="button"
                            key={option.id}
                            className={`option-row${isSelected ? ' option-row--selected' : ''}`}
                            disabled={disabled}
                            onClick={() => toggleOption(group, option.id)}
                          >
                            <span className="option-row__name">
                              {option.name}
                              {option.price_delta_cents > 0 && (
                                <span className="option-row__price">+{formatPrice(option.price_delta_cents)}</span>
                              )}
                            </span>
                            <span
                              className={`option-row__control${group.selection_type === 'single' ? ' option-row__control--radio' : ''}${isSelected ? ' option-row__control--checked' : ''}`}
                              aria-hidden="true"
                            >
                              {isSelected && group.selection_type !== 'single' && (
                                <svg viewBox="0 0 16 16" fill="none">
                                  <path
                                    d="m3.5 8.5 2.8 2.8 6.2-6.6"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    {!isGroupValid(group, selected) && (
                      <p className="option-group__error">
                        {group.min_selections > 0 ? `Valitse vähintään ${group.min_selections}` : ''}
                      </p>
                    )}
                  </div>
                )
              })}

              {/* Oma toive jokaiseen tuotteeseen (käyttäjä 29.12.2026). */}
              <div className="option-group">
                <label className="option-group__header" htmlFor="item-note">
                  <span className="option-group__name">Toive ravintolalle</span>
                  <span className="option-group__hint">Ravintola toteuttaa toiveen, jos se onnistuu.</span>
                </label>
                <textarea
                  id="item-note"
                  className="item-modal__note"
                  rows={2}
                  maxLength={NOTE_MAX}
                  placeholder="Esim. kastike erikseen"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                />
              </div>

              {selectedItem.is_available === false ? (
                <div className="item-modal__actions">
                  <button type="button" className="item-modal__add item-modal__add--soldout" disabled>
                    Loppu valikoimasta
                  </button>
                </div>
              ) : restaurantClosed ? (
                <div className="item-modal__actions">
                  <button type="button" className="item-modal__add item-modal__add--soldout" disabled>
                    Ravintola on suljettu
                  </button>
                </div>
              ) : (
                <div className="item-modal__actions">
                  <div className="quantity-stepper">
                    <button
                      type="button"
                      aria-label="Vähennä määrää"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <span>{quantity}</span>
                    <button type="button" aria-label="Lisää määrää" onClick={() => setQuantity((q) => q + 1)}>
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className={`item-modal__add${justAdded ? ' item-modal__add--added' : ''}${addPulse ? ' item-modal__add--pulse' : ''}`}
                    onClick={addSelectedToCart}
                    disabled={justAdded || addPulse || !optionsValid}
                  >
                    {justAdded ? (
                      <>
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path
                            d="m5 10 3.5 3.5L15 6.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        Lisätty ostoskoriin
                      </>
                    ) : (
                      `Lisää ostoskoriin · ${formatPrice((dealPriceCents(selectedItem) + optionsDeltaCents) * quantity)}`
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default RestaurantPage
