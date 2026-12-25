import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { ArrowLeft, ArrowRight, Bell, ChevronDown, Search, SlidersHorizontal, Smartphone, } from 'lucide-react'
import MobileMenu from '../components/MobileMenu.jsx'
import HomeDesktopGrid from '../components/HomeDesktopGrid.jsx'
import SearchStart from '../components/SearchStart.jsx'
import SearchDialog from '../components/SearchDialog.jsx'
import { rememberSearch } from '../lib/recentSearches.js'
import { OPEN_TRACKING_EVENT } from '../components/ActiveOrderBubble.jsx'
import PromoCarousel from '../components/PromoCarousel.jsx'
import CartIcon from '../components/CartIcon.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import Header from '../components/Header.jsx'
import Footer from '../components/Footer.jsx'
import BrowseSheet from '../components/BrowseSheet.jsx'
import { browseToParams } from '../lib/browseFilters.js'
import HomeSidebar from '../components/HomeSidebar.jsx'
import AdBar from '../components/AdBar.jsx'
import HomeFeed from '../components/HomeFeed.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import DealsRow from '../components/DealsRow.jsx'
import { posterFor } from '../components/PosterCard.jsx'
import Skeleton from '../components/Skeleton.jsx'
import SearchSuggest from '../components/SearchSuggest.jsx'
import { getRestaurants } from '../lib/api.js'
import {
  ALL,
  CATEGORY_NAMES,
  CATEGORY_SHORT_LABELS,
  CATEGORY_SLOGANS,
  CATEGORY_TILE_META,
  DEFAULT_TILE_META,
  DEALS_RESTAURANTS,
  FILLER_TEMPLATES_BY_CATEGORY,
  categorySlug,
  padWithFillers,
  searchFillerRestaurants,
} from '../lib/categories.js'
import { useFavorites } from '../lib/useFavorites.js'
import { useCart } from '../lib/CartContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { ORDER_MODES, getOrderMode, saveOrderMode } from '../lib/orderMode.js'
import {
  isInServiceArea,
  openAddressPicker,
  saveDeliveryAddress,
  useDeliveryAddress,
  withDistance,
} from '../lib/deliveryAddress.js'
import { SERVICE_AREA } from '../lib/deliveryAddress.js'
import { SORT_COMPARATORS, rankRestaurants, useRankingSignals } from '../lib/ranking.js'
import { formatDisplayAddress, formatPrice } from '../lib/format.js'
import { BRAND_LOGOS } from '../lib/brandLogos.js'
import './Home.css'

// Rivin "Näytä kaikki" avaa listasivun rivin otsikolla, ei hakua (käyttäjän
// pyyntö 10.12.2026): hakusivu tunnistaa rivi-parametrin ja piilottaa hakukentän.
const rowPageHref = (filter, title) =>
  `/haku?q=${encodeURIComponent(filter)}&rivi=${encodeURIComponent(title)}`

// Mobiilin kategoriariveille ei näytetä kahvilaosiota lainkaan (käyttäjän päätös).
const HIDDEN_MOBILE_CATEGORIES = ['Kahvila']

// Haun aloitusnäkymän värikkäät kategorialaatikot: sama lista kuin työpöydän
// kategoriapalkissa (käyttäjän pyyntö 28.10.2026, aiemmin vain etusivun rivien
// kuusi), paitsi ne joista haku ei vielä löydä yhtään ravintolaa (esim.
// Tacot) - laatikko ei saa viedä tyhjään hakuun.
const SEARCH_CATEGORIES_WITH_FILLERS = CATEGORY_NAMES.filter((name) => searchFillerRestaurants(name).length > 0)

// "Lähelläsi"-rivi osoitteen antaneille: näin monta lähintä kaikista kategorioista.
const NEARBY_COUNT = 10
const NEARBY_ROW = 'Lähelläsi'
// Rivien otsikot mainoslauseina kategorian nimen sijaan (CATEGORY_SLOGANS,
// lib/categories.js). Vain otsikko vaihtuu: suodattimet, osoitteet
// (/kategoria/...) ja ruudunlukijan nuolinapit käyttävät edelleen kategorian
// nimeä. Puuttuva kategoria näkyy omalla nimellään.
const ROW_TITLES = { [NEARBY_ROW]: 'Aivan nurkan takana', ...CATEGORY_SLOGANS }

// Etusivun rivit teemoina ruokalajien sijaan (käyttäjän pyyntö 3.11.2026): ei
// rivejä, joissa on vierekkäin pelkkiä pizzoja tai burgereita. Jokainen rivi
// kokoaa ravintolat kaikista kategorioista omalla järjestyksellään, ja
// mixCategories pitää vierekkäiset kortit eri kategorioista. seeAll: hakusana,
// jonka hakusivu tunnistaa (lib/quickFilters.js).
const THEME_ROWS = [
  // Otsikot Bidropin omalla, vähän savolaisella äänellä (käyttäjän pyyntö
  // 3.11.2026: persoonaa).
  { id: 'Suosikit', title: 'Kuopiolaisten suosikit', compare: SORT_COMPARATORS.rating, seeAll: 'Arvio 4,5+' },
  { id: 'Nopeat', title: 'Tulloo vauhilla', compare: SORT_COMPARATORS.eta, seeAll: 'Alle 30 min' },
  // McDonald'sin tilalla Hesburger (käyttäjän pyyntö 3.11.2026): exclude pois
  // riviltä, first rivin ensimmäiseksi.
  {
    id: 'Uutta',
    title: 'Uskalla kokkeilla',
    compare: byNameHash,
    seeAll: 'Lähelläsi',
    exclude: ["McDonald's Kuopio Tehdaskatu"],
    first: 'Hesburger Kuopio Puijonkatu',
  },
  // Lisää teemarivejä (käyttäjän pyyntö 3.11.2026). categories: rivillä vain
  // nämä kategoriat, silti sekaisin.
  {
    id: 'Maailma',
    title: 'Maailma maistuu Kuopiossa',
    compare: byNameHash,
    categories: ['Aasialainen', 'Kiinalainen', 'Intialainen', 'Tacot', 'Italialainen', 'Kreikkalainen'],
  },
  {
    id: 'Kevyet',
    title: 'Kevyttä mut hyvvee',
    compare: SORT_COMPARATORS.rating,
    categories: ['Salaatit', 'Bowlit', 'Aasialainen', 'Aamiainen', 'Vegaani'],
  },
  {
    id: 'Lounas',
    title: 'Lounastauon pelastajat',
    compare: SORT_COMPARATORS.eta,
    categories: ['Kotiruoka', 'Salaatit', 'Intialainen', 'Kiinalainen', 'Italialainen'],
  },
  {
    id: 'Ilta',
    title: 'Iltanälkään sohvalle',
    compare: SORT_COMPARATORS.rating,
    categories: ['Burgerit', 'Kebab & Pizza', 'Tacot', 'Kiinalainen', 'Aasialainen'],
  },
]
const THEME_ROW_COUNT = 15

// Etusivun promokaruselli (PromoCarousel, käyttäjän speksi 8.11.2026).
// Kuvina alkuperäiset ravintolakuvat (käyttäjän pyyntö 8.11.2026) - vain
// suunnittelua varten, lupa ravintoloilta ennen julkaisua. Mainokset: sponsored.
// Bannerit: 1800 × 1000 px JPG public-kansioon ja rivi tähän listaan.
const AD_BANNERS = [
  {
    id: 'chitir-chicken',
    image: '/chitir-chicken-banneri.jpg',
    alt: 'Chitir Chicken',
    title: 'Chitir Chicken',
    description: 'Burgeriateria −35 % · 12,90 €',
    sponsored: true,
  },
  {
    id: 'kickin-korean',
    image: 'https://imageproxy.wolt.com/assets/6928177df7880d70c7d25991',
    alt: 'Kickin Korean',
    title: 'Kickin Korean',
    description: 'Korealaista katuruokaa · 15–25 min',
    sponsored: true,
  },
  // Hesburgerin banneri poistettu ja tilalle Maido (käyttäjä 23.12.2026).
  {
    id: 'maido',
    image: 'https://imageproxy.wolt.com/assets/6968c27738b41bac5ad3f942',
    alt: 'Maido Restaurant',
    title: 'Maido',
    description: 'Sushia ja japanilaista · 20–30 min',
    sponsored: true,
  },
]

const PROMO_ITEMS = [
  {
    id: 'subway',
    image: 'https://imageproxy.wolt.com/assets/68a861195a13d705dbfaa783',
    alt: 'Subway',
    title: 'Subway',
    description: 'Subit, wrapit ja salaatit · 10–20 min',
    sponsored: true,
  },
  {
    id: 'hesburger',
    image: 'https://imageproxy.wolt.com/assets/67ea79d0e3aca1debaea9cdd',
    alt: 'Hesburger',
    title: 'Hesburger',
    description: 'Burgerit ja ateriat · 15–25 min',
    sponsored: true,
  },
  {
    id: 'ozaki',
    image: 'https://imageproxy.wolt.com/assets/67332fbb149445354de03f5c',
    alt: 'Ozaki Sushi',
    title: 'Ozaki Sushi',
    description: 'Sushia ja sashimia · 20–30 min',
    sponsored: true,
  },
  {
    id: 'fjorno',
    image: 'https://imageproxy.wolt.com/assets/67331c914d55f07b7e8941ef',
    alt: 'Fjorno',
    title: 'Fjorno',
    description: 'Napolilainen pizza · ilmainen kuljetus',
    sponsored: true,
  },
]

// Hakupalkissa yksi selkeä teksti (käyttäjän pyyntö 4.11.2026, aiemmin
// vaihtuva vihje).
const SEARCH_PLACEHOLDER = 'Hae Bidropista'

// Tasainen mutta sekoitettu järjestys "Kokeile jotain uutta" -riville.
function nameHash(name) {
  let hash = 7
  for (const char of String(name ?? '')) hash = (hash * 33 + char.charCodeAt(0)) >>> 0
  return hash
}
function byNameHash(a, b) {
  return nameHash(a.name) - nameHash(b.name)
}

// Järjestys säilyy, mutta seuraavaksi otetaan ensimmäinen ravintola, jonka
// kategoria eroaa edellisestä kortista. Jos sellaista ei ole, otetaan seuraava.
function mixCategories(items) {
  const rest = [...items]
  const mixed = []
  while (rest.length > 0) {
    const last = mixed[mixed.length - 1]
    const index = last ? rest.findIndex((r) => r.category !== last.category) : 0
    mixed.push(rest.splice(index < 0 ? 0 : index, 1)[0])
  }
  return mixed
}
// Kovimmat tarjoukset -rivi tulee tätä kategoriariviä seuraavan rivin jälkeen
// (käyttäjän pyyntö 29.10.2026: yksi ravintolarivi lisää ennen tarjouksia).
// Ravintolat ja järjestys: DEALS_RESTAURANTS (lib/categories.js, sama lista
// kuin haussa).
const DEALS_ROWS_AFTER = 2
const FREE_DELIVERY_ROWS_AFTER = 2

// Sama ravintola ei saa näkyä allekkaisten rivien alussa yhtä aikaa (käyttäjän
// pyyntö 2.11.2026). Kunkin rivin ensimmäisiksi nostetaan ravintolat, jotka
// eivät olleet edellisen rivin ensimmäisten STARTS_SHOWN joukossa; muut
// siirtyvät rivin loppuun samassa järjestyksessä. Rivin sisältö ei muutu.
const STARTS_SHOWN = 5

function avoidRepeatedStarts(groups) {
  let previousStarts = new Set()
  return groups.map((group) => {
    const fresh = group.items.filter((r) => !previousStarts.has(r.name))
    const repeated = group.items.filter((r) => previousStarts.has(r.name))
    const items = [...fresh, ...repeated]
    previousStarts = new Set(items.slice(0, STARTS_SHOWN).map((r) => r.name))
    return { ...group, items }
  })
}

// Mainokset kiertävät automaattisesti. Tarjoukset ovat oikeita: TERVETULOA
// löytyy kassan PROMO_CODES-listalta ja backendin payments-reitiltä, ja
// noudossa ei tosiaan veloiteta kuljetusmaksua (kuljetushinta sovitaan vain
// kotiinkuljetuksessa). Järjestys on sekoitettu väreittäin, ettei kaksi
// samanväristä diaa osu peräkkäin - työpöydällä vierekkäiset diat näkyvät
// rinnakkain samaan aikaan.
// "Tilaa nyt" (käyttäjän kuva 27.10.2026): ravintolanostot hakevat ravintolan
// (search), koodi- ja noutobannerit vierittävät ravintolalistaan. light: valkoinen
// nappi oranssi- ja punapohjaisilla kampanjakuvilla, joilla oranssi katoaisi.
// Omat kuvat (käyttäjän kuvat 28.10.2026, public/promo-*.webp): hampurilaisateria
// Bidrop-kassilla ensimmäisenä ja kebab + pizza keskellä, nappi hakee kategorian;
// pyörälähetti kebab-dian jälkeen.
// BIDROP10- ja McDonald's-diat poistettiin 28.10.2026 (käyttäjän pyyntö).
// Karuselli piilotettu taas 29.10.2026 (käyttäjän pyyntö). Paikka on sivun
// alaosassa ravintolarivien jälkeen, suorakulmaiset diat. Takaisin vaihtamalla
// SHOW_HOME_ADS = true.
const SHOW_HOME_ADS = false

// Uusi etusivun sisältö (HomeFeed, 23.12.2026). Takaisin vanhaan: false.
const NEW_HOME_FEED = true

// Etusivulla vain header ja kategoriat (käyttäjä 23.12.2026: rakennetaan
// sisältö alusta). Sisältö ja footer takaisin: true.
const SHOW_HOME_CONTENT = false

// KOKEILU 3.11.2026 (käyttäjän pyyntö): kategoriakuvakkeet pois etusivulta.
// Takaisin: SHOW_HOME_CATEGORIES = true.
const SHOW_HOME_CATEGORIES = true

// Työpöydän vasen sivupalkki (Koti, Selaa kaikkia, kategoriat). Poistettu
// käyttäjän pyynnöstä 23.12.2026 uuden headerin myötä. Takaisin: true.
const SHOW_HOME_SIDEBAR = false
// Uusi flätti kuvakesarja (käyttäjän pyyntö 11.12.2026): aluksi vain pizza,
// lisää kategorioita sitä mukaa kun kuvakkeita tulee.
// Kategorioiden määrä etusivulla ja haun kategorialistassa.
const HOME_CATEGORY_COUNT = 8

const HOME_ADS = [
  {
    id: 'kuva-burgerit',
    img: '/promo-burger-bag.webp',
    code: null,
    lead: 'Nälkä yllätti?',
    title: 'Burgerit perille lämpiminä',
    cta: { search: 'Burgerit' },
  },
  {
    id: 'nosto-2',
    img: 'https://imageproxy.wolt.com/assets/67ea79d0e3aca1debaea9cdd',
    code: null,
    lead: 'Suosittu juuri nyt',
    title: 'Hesburger Kuopio',
    cta: { search: 'Hesburger' },
  },
  {
    id: 'kuva-kebab-pizza',
    img: '/promo-kebab-pizza.webp',
    code: null,
    lead: 'Kebabia vai pizzaa?',
    title: 'Kebab & pizza lähelläsi',
    cta: { search: 'Kebab' },
  },
  {
    // Pyörälähetti syysillassa (käyttäjän kuva 28.10.2026): Bidropin idea -
    // kuljettajat tarjoavat hinnan, asiakas valitsee. Kuvan vasen puoli on
    // valmiiksi tumma, joten tummennusta ei tarvita; napautus vierittää ravintoloihin.
    id: 'kuva-kuljettaja',
    img: '/promo-courier-night.webp',
    code: null,
    lead: 'Kuljettajat tarjoavat, sinä valitset',
    title: 'Kuljetus sinun hinnallasi',
    cta: {},
  },
  {
    id: 'tervetuloa',
    img: '/promo-banner-gift-v2.png',
    code: 'TERVETULOA',
    lead: 'Käytä koodia',
    title: '−40 % ensimmäisestä tilauksestasi!',
    cta: { light: true },
  },
  {
    id: 'nosto-3',
    img: 'https://imageproxy.wolt.com/assets/68a57621e6b217110a27d3ea',
    code: null,
    lead: 'Ilmainen kuljetus juuri nyt',
    title: 'Volkan ravintola',
    cta: { search: 'Volkan' },
  },
  {
    id: 'nouto',
    img: '/promo-banner-shopping-bag-v2.png',
    code: null,
    // Lyhyt yläteksti ja kahdelle riville jakautuva otsikko (28.10.2026): aiempi
    // 'Ei kuljetusmaksua — nouda itse' rivittyi rikki ja toisti nouda itse.
    lead: 'Ei kuljetusmaksua',
    title: 'Nouda itse ravintolasta',
    cta: { light: true },
  },
]
const AD_ROTATE_MS = 5000

function Home() {
  const [searchParams, setSearchParams] = useSearchParams()
  const cart = useCart()
  const [restaurants, setRestaurants] = useState([])
  const [status, setStatus] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [activeCategory, setActiveCategory] = useState(() => searchParams.get('category') ?? ALL)
  const [browseOpen, setBrowseOpen] = useState(false)
  // Puhelimen hamburger-valikko (8.11.2026).
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') ?? '')
  const deliveryAddress = useDeliveryAddress()
  const { customer, isAuthenticated } = useAuth()
  // Nimikirjaimet puhelimen headerin tilinappiin (sama logiikka kuin AccountMenu).
  const customerInitials = (() => {
    const parts = customer?.name?.trim().split(/\s+/).filter(Boolean) ?? []
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return (parts[0]?.[0] || customer?.email?.[0] || '?').toUpperCase()
  })()
  // Kirjautuneen tiliin tallennettu osoite toimitusosoitteeksi, jos selaimessa
  // ei vielä ole osoitetta (esim. kirjautuminen ensikäynnin näkymästä).
  useEffect(() => {
    if (deliveryAddress || customer?.address_lat == null || customer?.address_lng == null) return
    // Vain Kuopion alueen osoite kelpaa toimitusosoitteeksi.
    if (!isInServiceArea({ lat: customer.address_lat, lng: customer.address_lng })) return
    saveDeliveryAddress({
      label: customer.address.split(',')[0].trim(),
      full: customer.address,
      lat: customer.address_lat,
      lng: customer.address_lng,
    })
  }, [customer, deliveryAddress])
  const { popularity } = useRankingSignals()
  const [adIndex, setAdIndex] = useState(0)
  const { favoriteIds, toggleFavorite } = useFavorites()
  // Muilta sivuilta tultaessa (puhelimen hakukuvake, 11.12.2026) koko ruudun
  // haku aukeaa suoraan: navigate('/', { state: { openSearch: true } }).
  const location = useLocation()
  // Toimitus/Nouto-valinta osoiterivillä (käyttäjä 23.12.2026); kassa muistaa saman.
  const [orderMode, setOrderMode] = useState(getOrderMode)
  const [modeSheetOpen, setModeSheetOpen] = useState(false)
  const [modeToast, setModeToast] = useState(null)
  // Tilaustavan vaihto: tallennus, kassa muistaa, ja hetken näkyvä vahvistus.
  const changeOrderMode = (mode) => {
    if (mode === orderMode) return
    setOrderMode(mode)
    saveOrderMode(mode)
    setModeToast(mode === "pickup" ? "Nouto valittu – ei toimitusmaksua" : "Toimitus valittu")
  }
  useEffect(() => {
    if (!modeToast) return undefined
    const timer = setTimeout(() => setModeToast(null), 2600)
    return () => clearTimeout(timer)
  }, [modeToast])
  // Noudon etäisyydet osoitteesta tai, jos sitä ei ole, Kuopion keskustasta.
  const pickupOrigin = deliveryAddress ? { lat: deliveryAddress.lat, lng: deliveryAddress.lng } : { lat: SERVICE_AREA.lat, lng: SERVICE_AREA.lng }
  const [howSheetOpen, setHowSheetOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(() => Boolean(location.state?.openSearch))
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false)
  // "Avaa sovellus" -napin paneeli (käyttäjän pyyntö 3.11.2026).
  const [appSheetOpen, setAppSheetOpen] = useState(false)
  // Työpöydän kategoriarivin vierityspainike.
  const catsRef = useRef(null)
  // Työpöydän logorivin vierityspainike.
  const brandsRef = useRef(null)
  // Logorivin nuolet vain sille suunnalle, jolle on vieritettävää: vasen nuoli
  // palauttaa alkuun (käyttäjä: sivulle vierittäessä ei päässyt takaisin).
  const [brandsScroll, setBrandsScroll] = useState({ left: false, right: true })
  function updateBrandsScroll() {
    const row = brandsRef.current
    if (!row) return
    const left = row.scrollLeft > 4
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
    setBrandsScroll((current) => (current.left === left && current.right === right ? current : { left, right }))
  }
  useEffect(() => {
    updateBrandsScroll()
    window.addEventListener('resize', updateBrandsScroll)
    return () => window.removeEventListener('resize', updateBrandsScroll)
  }, [])
  // Puhelimella kiinnittyvä hakukenttä saa varjon vasta, kun se on ylälaidassa.
  const searchStickyRef = useRef(null)
  // Puhelimella logorivi pysyy ylhäällä, osoiterivi ja kategoriakuvakkeet
  // vierivät pois ja logorivin alle kiinnittyy pilleririvi (käyttäjä 25.12.2026).
  // 56 = logorivin korkeus (sama kuin .home-pills top, Home.css).
  const catsWrapRef = useRef(null)
  const [pillsVisible, setPillsVisible] = useState(false)
  useEffect(() => {
    const el = catsWrapRef.current
    if (!el) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setPillsVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 56),
      { rootMargin: '-56px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  // Osoiterivi liukuu piiloon alaspäin vieritettäessä ja takaisin logorivin
  // alle, kun vieritetään ylös (käyttäjä 25.12.2026). Tila on luokkana
  // html-elementissä eikä Reactissa, jottei koko etusivu piirry uudelleen
  // kesken liukuman. Pieni liike ei vaihda tilaa.
  useEffect(() => {
    const root = document.documentElement
    const row = searchStickyRef.current
    let height = 0
    let turnY = window.scrollY
    let lastY = window.scrollY
    let goingUp = false
    const measure = () => {
      height = row?.offsetHeight ?? 0
      root.style.setProperty('--home-address-h', `${height}px`)
    }
    function onScroll() {
      const y = Math.max(0, window.scrollY)
      if (y === lastY) return
      const up = y < lastY
      if (up !== goingUp) {
        goingUp = up
        turnY = lastY
      }
      lastY = y
      if (y <= height) root.classList.remove('home-address-away')
      else if (Math.abs(y - turnY) >= 10) root.classList.toggle('home-address-away', !up)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (row) observer.observe(row)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      root.classList.remove('home-address-away')
      root.style.removeProperty('--home-address-h')
    }
  }, [])
  const navigate = useNavigate()
  const adTrackRef = useRef(null)
  // Ohjelmallinen scrollTo laukaisee itse scroll-tapahtumia koko animaation ajan
  // - ilman tätä lippua alla oleva scroll-kuuntelija tulkitsisi ne pyyhkäisyksi
  // kesken liikkeen ja laskisi adIndexin takaisin lähtöruutuun, jolloin nuoli
  // näytti siltä että dia lähtee liikkeelle mutta peruuntuu itsestään.
  const isProgrammaticAdScroll = useRef(false)
  const adScrollTarget = useRef(0)
  const adScrollSafetyTimer = useRef(null)

  // Reagoi ?q=/?category=-parametreihin myös silloin kun ollaan jo etusivulla
  // (esim. promo-karusellin kategoria-nosto navigoi tänne ilman uudelleenmounttausta,
  // jolloin useState-lazy-alkuarvo ei enää ajaisi uudelleen). Siivotaan osoiterivi heti.
  useEffect(() => {
    if (!searchParams.has('q') && !searchParams.has('category')) return

    if (searchParams.has('q')) setSearchQuery(searchParams.get('q') ?? '')
    if (searchParams.has('category')) setActiveCategory(searchParams.get('category') ?? ALL)
    setSearchParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  useEffect(() => {
    let cancelled = false

    getRestaurants()
      .then((data) => {
        if (cancelled) return
        setRestaurants(data)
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
  }, [])

  // Kaupunkisuodatin korvattiin toimitusosoitteella: ravintoloita ei enää
  // piiloteta kaupungin mukaan, vaan ne järjestetään etäisyyden mukaan.
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const baseFiltered = restaurants.filter((r) => !normalizedQuery || r.name.toLowerCase().includes(normalizedQuery))
  // Mobiilissa ei ole enää kategoriavalitsinta - näytetään sen sijaan yksi vaakarivi per
  // kategoria (samaan tapaan kuin Wolt), riippumatta activeCategory-tilasta.
  //
  // Rivi näytetään myös kategorialle jolla ei ole vielä yhtään oikeaa ravintolaa,
  // kunhan sille on täytepohjia (FILLER_TEMPLATES_BY_CATEGORY) - muuten yhdeksän
  // uutta kategoriaa (Kebab, Ramen, jne.) eivät näkyisi missään vaikka niille on
  // sekä kuva kategoriarivillä että täyteravintola.
  const categoriesWithContent = Array.from(
    new Set([...baseFiltered.map((r) => r.category), ...Object.keys(FILLER_TEMPLATES_BY_CATEGORY)]),
  )
  // Kaikki kategoriat, joilla on piirretty kuvake, näkyvät heti - myös ne,
  // joissa ei vielä ole ravintoloita (käyttäjän pyyntö 29.10.2026; kategoriasivu
  // kertoo silloin "tulossa pian"). Muut vain kun niissä on sisältöä.
  // Vain 8 kategoriaa (käyttäjän pyyntö 3.11.2026), kaikilla flätti kuvake.
  // Kahvila pois etusivun kategoriariviltä (käyttäjän pyyntö 3.11.2026).
  // Suodatinpainikkeen valintasivun kategoriat (7.11.2026): vain ne, joissa on ravintoloita.
  const chipCategories = CATEGORY_NAMES.filter(
    (name) => categoriesWithContent.includes(name) && !HIDDEN_MOBILE_CATEGORIES.includes(name),
  )
  const searchCategories = CATEGORY_NAMES.filter(
    (name) =>
      name !== 'Kahvila' &&
      (Boolean(CATEGORY_TILE_META[name]?.icon) ||
      SEARCH_CATEGORIES_WITH_FILLERS.includes(name) ||
      restaurants.some((r) => r.category === name)),
  ).slice(0, HOME_CATEGORY_COUNT)
  const mobileCategoryGroups = categoriesWithContent
    .filter((category) => !HIDDEN_MOBILE_CATEGORIES.includes(category))
    .map((category) => ({
      category,
      // Järjestys lib/ranking.js:n säännöllä: sponsoroidut paikoille 1 ja 4,
      // muut pisteiden mukaan, kiinni olevat ja täytepohjat lopussa.
      items: rankRestaurants(
        withDistance(
          padWithFillers(
            category,
            baseFiltered.filter((r) => r.category === category),
          ),
          deliveryAddress,
        ),
        { address: deliveryAddress, popularity },
      ),
    }))
    .filter((group) => group.items.length > 0)

  // Lähimmät kaikista kategorioista omana rivinään ennen kategorioita - se on
  // koko osoitteen kysymisen pointti. Ilman osoitetta riviä ei ole.
  const nearbyGroup = deliveryAddress
    ? {
        category: NEARBY_ROW,
        // Lähin ensin (asiakkaan kannalta valmis järjestys), ylimpänä enintään yksi
        // sponsori. Kategoriarivien sponsorimerkit pois - tämä rivi valitsee omansa.
        items: rankRestaurants(
          mobileCategoryGroups.flatMap((group) => group.items.map(({ sponsored: _sponsored, ...r }) => r)),
          { address: deliveryAddress, popularity, compare: SORT_COMPARATORS.distance },
        ).slice(0, NEARBY_COUNT),
      }
    : null

  // Kategoriarivit näkyvät nyt myös työpöydällä (otsikko + vaakarivi, kuten
  // Woltissa). activeCategory tulee vain ?category=-parametrista - työpöydän
  // kategorialaatikot vievät nykyään hakutuloksiin eivätkä suodata tätä sivua.
  // Teemarivit kaikista ravintoloista (sama ravintola vain kerran per rivi).
  const allRowRestaurants = mobileCategoryGroups
    .flatMap((group) => group.items.map(({ sponsored: _sponsored, ...r }) => r))
    .filter((r, index, all) => all.findIndex((other) => other.name === r.name) === index)
  const themeGroups = THEME_ROWS.map((row) => ({
    category: row.id,
    title: row.title,
    seeAll: row.seeAll,
    first: row.first,
    items: rankRestaurants(
      allRowRestaurants.filter(
        (r) => (!row.categories || row.categories.includes(r.category)) && !row.exclude?.includes(r.name),
      ),
      {
        address: deliveryAddress,
        popularity,
        compare: row.compare,
      },
    )
      // first mukaan rivin alkuun ennen rajausta, ettei se putoa pois.
      .sort((x, y) => (y.name === row.first) - (x.name === row.first))
      .slice(0, THEME_ROW_COUNT),
  })).filter((group) => group.items.length > 0)


  const visibleCategoryGroups = avoidRepeatedStarts(
    activeCategory === ALL
      ? [...(nearbyGroup ? [nearbyGroup] : []), ...themeGroups]
      : mobileCategoryGroups.filter((group) => group.category === activeCategory),
  ).map((group) => {
    const items = mixCategories(group.items)
    const firstIndex = group.first ? items.findIndex((r) => r.name === group.first) : -1
    if (firstIndex > 0) items.unshift(...items.splice(firstIndex, 1))
    return { ...group, items }
  })

  // Kovimmat tarjoukset -rivi (DealsRow) Kebab & Pizzaa seuraavan rivin jälkeen:
  // DEALS_RESTAURANTS-listan ravintolat samoista (täydennetyistä) riveistä,
  // listan järjestyksessä. Korttien sponsorimerkit pois. (Noutokuponki
  // PickupOfferBanner poistettiin 28.10.2026, käyttäjän pyyntö.)
  const rowRestaurants = mobileCategoryGroups.flatMap((group) => group.items)
  const dealsItems = DEALS_RESTAURANTS.map((name) => rowRestaurants.find((r) => r.name === name))
    .filter(Boolean)
    .map(({ sponsored: _sponsored, ...r }) => r)
  const dealsAnchorIndex =
    activeCategory === ALL && dealsItems.length > 0
      ? 0
      : -1
  const dealsAfterIndex =
    dealsAnchorIndex < 0 ? -1 : Math.min(dealsAnchorIndex + DEALS_ROWS_AFTER, visibleCategoryGroups.length - 1)

  // Ilmaiset kuljetukset -rivi (käyttäjän pyyntö 1.11.2026): samannäköinen
  // nosto kuin Kovimmat tarjoukset, ravintolat joilla on ilmainen kuljetus.
  // Kaksi riviä tarjousrivin jälkeen (tai ensimmäisen rivin jälkeen).
  const freeDeliveryItems = rowRestaurants
    .filter((r) => r.free_delivery)
    .filter((r, index, all) => all.findIndex((other) => other.name === r.name) === index)
    .slice(0, 10)
    .map(({ sponsored: _sponsored, ...r }) => r)
    // Omalla julisteella olevat ensin (käyttäjä 23.12.2026).
    .sort((x, y) => (posterFor(y.name) ? 1 : 0) - (posterFor(x.name) ? 1 : 0))
  const freeDeliveryAfterIndex =
    activeCategory === ALL && freeDeliveryItems.length > 0
      ? Math.min((dealsAfterIndex < 0 ? 0 : dealsAfterIndex) + FREE_DELIVERY_ROWS_AFTER, visibleCategoryGroups.length - 1)
      : -1

  // adIndex riippuvuutena: ajastin nollautuu myös kun palloa painetaan, jolloin
  // käsin valittu mainos ehtii näkyä täyden ajan.
  useEffect(() => {
    if (!SHOW_HOME_ADS) return undefined
    const timer = setInterval(() => setAdIndex((i) => (i + 1) % HOME_ADS.length), AD_ROTATE_MS)
    return () => clearInterval(timer)
  }, [adIndex])

  // Bannerit ovat vierivällä radalla, joten indeksin vaihtuminen tarkoittaa
  // vieritystä eikä ristiinhäivytystä. offsetLeft luetaan diasta itsestään,
  // jottei leveyttä ja väliä tarvitse laskea uudestaan CSS:n rinnalla.
  useEffect(() => {
    const track = adTrackRef.current
    const slide = track?.children[adIndex]
    if (!track || !slide) return
    const target = slide.offsetLeft - track.offsetLeft
    // Jos rata on jo kohdallaan (esim. ensimmäinen renderöinti, adIndex=0 ja
    // scrollLeft=0), scrollTo ei liikuta mitään eikä siis laukaise yhtään
    // scroll-tapahtumaa - lippu jäisi ikuisesti "käynnissä"-tilaan eikä
    // ensimmäistä oikeaa pyyhkäisyä koskaan huomattaisi.
    if (Math.abs(track.scrollLeft - target) < 1) return
    isProgrammaticAdScroll.current = true
    adScrollTarget.current = target
    clearTimeout(adScrollSafetyTimer.current)
    // Varmuuskatkaisu: jos selain jostain syystä ei koskaan saavuta täsmälleen
    // kohdetta (esim. animaatio perutaan kesken), lippu ei saa jäädä ikuisesti
    // päälle ja tukkia kaikkea myöhempää pyyhkäisyä.
    adScrollSafetyTimer.current = setTimeout(() => {
      isProgrammaticAdScroll.current = false
    }, 1000)
    track.scrollTo({ left: target, behavior: 'smooth' })
  }, [adIndex])

  // Pyyhkäisy radalla päivittää pallot. Ilman tätä käsin vieritetty banneri
  // näyttäisi pallojen mukaan väärältä.
  //
  // isProgrammaticAdScroll suodattaa pois scrollTo():n omat tapahtumat: ilman
  // sitä tämä kuuntelija laskisi lähimmän dian jo animaation ensimmäisillä
  // freimeillä (jolloin rata on vielä lähellä lähtöruutua) ja asettaisi
  // adIndexin takaisin - mikä puolestaan laukaisisi yllä olevan efektin
  // vierittämään radan takaisin, eli nuoli näytti siltä että dia peruuntuu itse
  // itsensä kesken liikkeen.
  //
  // Lippu puretaan SIJAINNIN perusteella (onko rata saapunut adScrollTargetiin),
  // ei ajastimella - aiempi 120ms debounce -versio lakkasi luottamasta
  // ohjelmalliseen vieritykseen liian aikaisin aina kun selain ehti jättää yli
  // 120ms:n tauon kahden scroll-tapahtuman väliin kesken animaation, jolloin
  // tämä kuuntelija luuli sen olevan käyttäjän pyyhkäisy kesken matkan ja
  // laski adIndexin takaisin lähtöruutuun.
  useEffect(() => {
    const track = adTrackRef.current
    if (!track) return undefined

    function onTrackScroll() {
      if (isProgrammaticAdScroll.current) {
        if (Math.abs(track.scrollLeft - adScrollTarget.current) < 2) {
          isProgrammaticAdScroll.current = false
          clearTimeout(adScrollSafetyTimer.current)
        }
        return
      }

      const slides = Array.from(track.children)
      const nearest = slides.reduce(
        (best, slide, i) => {
          const distance = Math.abs(slide.offsetLeft - track.offsetLeft - track.scrollLeft)
          return distance < best.distance ? { i, distance } : best
        },
        { i: 0, distance: Infinity },
      )
      setAdIndex((current) => (current === nearest.i ? current : nearest.i))
    }

    track.addEventListener('scroll', onTrackScroll, { passive: true })
    return () => {
      track.removeEventListener('scroll', onTrackScroll)
      clearTimeout(adScrollSafetyTimer.current)
    }
  }, [])

  // Kampanjabannerin "Tilaa nyt": ensimmäiseen ravintolariviin (rivien
  // scroll-margin jättää headerin ja kategoriarivin alle tilaa).
  function scrollToRestaurants() {
    document.querySelector('.category-row')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // Hakuehdotukset ovat datassa oikeasti esiintyviä kategorioita, yleisimmät
  // ensin - ei käsin keksittyä listaa, joka vanhenisi kun valikoima muuttuu.
  const popularSearches = useMemo(() => {
    const counts = new Map()
    for (const restaurant of restaurants) {
      if (!restaurant.category) continue
      counts.set(restaurant.category, (counts.get(restaurant.category) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([category]) => category)
  }, [restaurants])


  // Kategoriarivin nuolet. Vieritettävä säiliö haetaan napin omasta rivistä,
  // jolloin jokainen rivi ei tarvitse omaa refiä. Askel on kaksi korttia,
  // jotta nuoli tuntuu liikuttavan riviä eikä nytkäyttävän sitä.
  function scrollRow(e, direction) {
    const scroller = e.currentTarget.closest('.category-row')?.querySelector('.category-row__scroll')
    if (!scroller) return
    const card = scroller.querySelector('.restaurant-card')
    const step = card ? card.getBoundingClientRect().width + 16 : scroller.clientWidth * 0.8
    scroller.scrollBy({ left: direction * step * 2, behavior: 'smooth' })
  }

  // Uuden etusivun rivit: kategoriarivit ja Ilmaiset kuljetukset -julisterivi
  // samassa kohdassa kuin ennen.
  const feedGroups = visibleCategoryGroups.flatMap(({ category, title, seeAll, items }, groupIndex) => [
    {
      key: category,
      title: title ?? ROW_TITLES[category] ?? category,
      seeAllTo:
        seeAll || category === NEARBY_ROW
          ? rowPageHref(seeAll ?? 'Lähelläsi', title ?? ROW_TITLES[category] ?? category)
          : `/kategoria/${categorySlug(category)}`,
      items,
    },
    ...(groupIndex === freeDeliveryAfterIndex && freeDeliveryItems.length > 0
      ? [
          {
            key: 'free-delivery-row',
            title: 'Ilmaiset kuljetukset',
            seeAllTo: rowPageHref('Ilmainen kuljetus', 'Ilmaiset kuljetukset'),
            items: freeDeliveryItems,
            posters: true,
          },
        ]
      : []),
  ])

  // Ensikäynnin osoitenäkymä (WelcomeAddress) poistettu 13.12.2026: yleissivu (/) hoitaa osoitteen.
  return (
    <div className={`page page--home${isAuthenticated ? '' : ' is-guest'}`}>
      {desktopSearchOpen && (
        <SearchDialog
          restaurants={allRowRestaurants}
          categories={[...new Set([...popularSearches, ...searchCategories])].slice(0, 8)}
          onClose={() => setDesktopSearchOpen(false)}
        />
      )}

      {/* Mobiilin koko ruudun hakunäkymä. Ehdotukset tulevat samasta
          SearchSuggest-komponentista kuin headerin pudotusvalikossa. */}
      {searchOpen && (
        <div className="home-search-overlay home-search-overlay--v2">
          <div className="home-search-overlay__bar">
            <div className="home-search">
              {/* Takaisin-nuoli kentän sisällä (käyttäjän mallikuva 22.12.2026). */}
              <button
                type="button"
                className="home-search-overlay__back"
                aria-label="Sulje haku"
                onClick={() => setSearchOpen(false)}
              >
                <ArrowLeft size={24} strokeWidth={2.4} aria-hidden="true" />
              </button>
              <input
                type="search"
                aria-label="Hae Bidropista"
                placeholder="Hae Bidropista"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    rememberSearch(searchQuery)
                    setSearchOpen(false)
                    navigate(`/haku?q=${encodeURIComponent(searchQuery.trim())}`)
                  }
                }}
              />
              {searchQuery && (
                <button type="button" aria-label="Tyhjennä haku" onClick={() => setSearchQuery('')}>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
            {/* ×-sulkunappi (käyttäjän pyyntö 10.11.2026, ei Peruuta-tekstiä). */}
            <button
              type="button"
              className="home-search-overlay__close"
              aria-label="Sulje haku"
              onClick={() => setSearchOpen(false)}
            >
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {searchQuery.trim() ? (
            <SearchSuggest query={searchQuery} variant="fullscreen" onNavigate={() => setSearchOpen(false)} />
          ) : (
            // Suosituimmat luokat listana ikoneineen (käyttäjän mallikuva 22.12.2026).
            <div className="home-search-cats">
              <p className="home-search-cats__title">Mitä tekis mieli?</p>
              <ul>
                {FLAT_CATEGORY_TILES.map((tile) => (
                  <li key={tile.label}>
                    <Link to={tile.href} className="home-search-cats__row" onClick={() => setSearchOpen(false)}>
                      <img src={tile.icon} alt="" aria-hidden="true" />
                      <span>{tile.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              {/* Ravintolakorttien vaakarivi poistettu hakunäkymästä (käyttäjä 23.12.2026). */}
            </div>
          )}
        </div>
      )}

      <Header
        search={{ value: searchQuery, onChange: setSearchQuery, placeholder: 'Hae Bidropista...' }}
        showAddress
        orderMode={orderMode}
        onOrderModeChange={changeOrderMode}
        // Ostoskori aina näkyvissä kirjautuneelle (käyttäjän pyyntö 3.11.2026).
        // Kirjautumattomalle vain, kun korissa on tuotteita.
        // Työpöydällä kori-pilleri aina (mallikuva 6.11.2026); puhelimella
        // tyhjä kori vain kirjautuneelle (Home.css piilottaa muilta).
        cartAlways
        // Puhelimella haku avautuu headerin suurennuslasista (käyttäjän pyyntö
        // 3.11.2026, hakupalkki poistettu). Työpöydällä piilossa (Home.css).
        onMenu={() => setMenuOpen(true)}
        actions={
          <>
            {/* Puhelimen headerin pyöreät napit Woltin tapaan (käyttäjän mallikuva
                23.12.2026): haku, tili ja ostoskori. Vain puhelimella (Home.css). */}
            <div className="hm-actions">
              <button type="button" className="hm-btn" aria-label="Hae" onClick={() => setSearchOpen(true)}>
                <Search size={19} strokeWidth={2.3} aria-hidden="true" />
              </button>
              {isAuthenticated ? (
                <Link to="/asetukset" className="hm-btn hm-btn--avatar" aria-label="Oma tili">
                  {customerInitials}
                </Link>
              ) : (
                <Link to="/login" state={{ from: '/ravintolat' }} className="hm-join">
                  Liity
                </Link>
              )}
              {/* Kirjautumattomalle kori vasta, kun siinä on jotain (käyttäjä 25.12.2026). */}
              {(isAuthenticated || cart.count > 0) && (
                <Link to="/ostoskori" className="hm-btn" aria-label={`Ostoskori, ${cart.count} tuotetta`}>
                  <CartIcon size={19} />
                  {cart.count > 0 && <span className="hm-btn__badge">{cart.count}</span>}
                </Link>
              )}
            </div>
            <button
              type="button"
              className="home-header-search"
              aria-label="Hae ravintoloita ja ruokia"
              // Leveällä näytöllä hakuikkuna, puhelimella koko ruudun haku.
              onClick={() => (window.matchMedia('(min-width: 781px)').matches ? setDesktopSearchOpen(true) : setSearchOpen(true))}
            >
              <Search size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </>
        }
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


      {/* Työpöydän kategoriat teksteinä headerin alla, kiinni vieritettäessä. Tämä on
          sivun suora lapsi eikä .home-contentin sisällä, jotta sticky pysyy koko sivun. */}

      {/* Työpöydän navigaatiosivupalkki (6.11.2026), puhelimella piilossa. */}
      {SHOW_HOME_SIDEBAR && <HomeSidebar />}
      <main className="home-content">
        <div className="home-main">
          {menuOpen && <MobileMenu
              onClose={() => setMenuOpen(false)}
              onOpenApp={() => setAppSheetOpen(true)}
              onOpenSearch={() => (window.matchMedia('(min-width: 781px)').matches ? setDesktopSearchOpen(true) : setSearchOpen(true))}
            />}

          {modeSheetOpen && (
            <BottomSheet compact onClose={() => setModeSheetOpen(false)} labelledBy="mode-sheet-title">
              {(close) => (
                <div className="mode-sheet">
                  <h2 id="mode-sheet-title">Miten haluat tilata?</h2>
                  <div className="mode-sheet__list" role="radiogroup" aria-labelledby="mode-sheet-title">
                    {ORDER_MODES.map((mode) => (
                      <button
                        key={mode.value}
                        type="button"
                        role="radio"
                        aria-checked={orderMode === mode.value}
                        className={`mode-sheet__opt${orderMode === mode.value ? " is-active" : ""}`}
                        onClick={() => {
                          changeOrderMode(mode.value)
                          close()
                        }}
                      >
                        <span className="mode-sheet__text">
                          <span className="mode-sheet__label">{mode.label}</span>
                          <span className="mode-sheet__note">{mode.note}</span>
                        </span>
                        <span className="mode-sheet__radio" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </BottomSheet>
          )}

          {appSheetOpen && (
            <BottomSheet compact onClose={() => setAppSheetOpen(false)} labelledBy="app-sheet-title">
              {(close) => (
                <div className="app-sheet">
                  <Smartphone className="app-sheet__icon" size={28} strokeWidth={1.8} aria-hidden="true" />
                  <h2 id="app-sheet-title">Sovellus on vielä uunissa</h2>
                  <p>Bidrop-sovellus tulee pian App Storeen ja Google Playhin. Siihen asti tilaat kätevästi täältä.</p>
                  <button type="button" className="app-sheet__ok" onClick={close}>
                    Selvä
                  </button>
                </div>
              )}
            </BottomSheet>
          )}

          {/* Vieritettäessä ylälaitaan jäävät vain osoite ja hakupalkki (käyttäjän
              pyyntö 4.11.2026): logo ja napit vierivät pois, tämä lohko kiinnittyy. */}
          <div className="home-sticky-top" ref={searchStickyRef}>
          {/* Mobiilin yläosa: osoite headerin osana yhtenä rivinä logon alla
              (käyttäjän valinta 3.11.2026). Napautus avaa saman osoiteikkunan
              kuin työpöydän headerissa. */}
          <div className="home-mobile-top">
            <button
              type="button"
              className="home-address"
              aria-haspopup="dialog"
              aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
              onClick={openAddressPicker}
            >
              {/* Woltin tapaan pieni "Toimita nyt" ja lihava osoite (käyttäjän mallikuva 3.11.2026). */}
              {/* Omalla äänellä (käyttäjän pyyntö 3.11.2026). */}
              <span className="home-address__label">Tuodaan heti</span>
              <span className="home-address__value">
                {/* Sijainti-ikoni näkyy vain kiinnitettynä (vieritettäessä), jolloin
                    osoite tiivistyy yhdelle riville (käyttäjän pyyntö 4.11.2026). */}
                {/* Täytetty sijaintineula valkoisella pisteellä (käyttäjän mallikuva 4.11.2026). */}
                <svg className="home-address__stuck-pin" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.3 7.3 11.9a1 1 0 0 0 1.4 0C13.4 21.3 20 15.4 20 10a8 8 0 0 0-8-8Z"
                    fill="currentColor"
                  />
                  <circle cx="12" cy="10" r="3" fill="#fff" />
                </svg>
                {/* Koko osoite postinumeron ja kaupungin kanssa (käyttäjän pyyntö
                    4.11.2026), esim. "Metsurintie 5, 70150 Kuopio". */}
                <span>
                  {orderMode === 'pickup'
                    ? `Lähellä: ${deliveryAddress ? deliveryAddress.label : 'Kuopion keskusta'}`
                    : deliveryAddress
                      ? formatDisplayAddress(deliveryAddress.full) || deliveryAddress.label
                      : 'Lisää toimitusosoite'}
                </span>
                <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
              </span>
            </button>
            {/* Toimitus/Nouto osoiterivin oikeassa reunassa (käyttäjä 23.12.2026). */}
            {/* Yksi nappi: näkyy valittu tapa, painallus avaa alhaalta valintapaneelin (käyttäjä 23.12.2026). */}
            <button
              type="button"
              className="hm-mode"
              aria-label={`Tilaustapa: ${orderMode === "pickup" ? "Nouto" : "Toimitus"}. Vaihda`}
              aria-haspopup="dialog"
              onClick={() => setModeSheetOpen(true)}
            >
              {ORDER_MODES.find((mode) => mode.value === orderMode)?.label}
              <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
            </button>
            {/* Haku, ilmoitukset ja ostoskori osoitteen oikealla (mallikuva 8.11.2026).
                Kellon piste näkyy, kun tilaus on käynnissä (Home.css :has). */}
            <div className="home-mobile-actions">
              <button type="button" className="home-mobile-icon" aria-label="Hae" onClick={() => setSearchOpen(true)}>
                <Search size={21} strokeWidth={2.2} aria-hidden="true" />
              </button>
              {/* Käynnissä olevan tilauksen aikana kello avaa seurannan (kartta ja
                  kuljettajat, ActiveOrderBubble); muuten tilauslista. */}
              {/* Kello vain kirjautuneille (käyttäjä 22.12.2026). */}
              {isAuthenticated && (
                <Link
                  to="/omat-tilaukset"
                  className="home-mobile-icon home-mobile-bell"
                  aria-label="Tilaukset ja ilmoitukset"
                  onClick={(e) => {
                    if (!document.querySelector('.header-order-clock')) return
                    e.preventDefault()
                    window.dispatchEvent(new Event(OPEN_TRACKING_EVENT))
                  }}
                >
                  <Bell size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                )}
              <Link to="/ostoskori" className="home-mobile-icon home-mobile-cart" aria-label={`Ostoskori, ${cart.count} tuotetta`}>
                <CartIcon size={21} />
                {cart.count > 0 && <span className="home-mobile-cart__badge">{cart.count}</span>}
              </Link>
            </div>
          </div>

          {/* Puhelimella header vierii pois ja vain haku jää ylälaitaan (käyttäjän
              pyyntö 29.10.2026). Oma lohkonsa suoraan mainin alla, jotta kiinnitys
              kestää koko sivun. */}
          <div className="home-search-sticky">
            <div className="home-search" onClick={() => setSearchOpen(true)}>
              {/* Ohut suurennuslasi ja oikealla suodatinpainike (mallikuva 4.11.2026). */}
              <Search className="home-search__icon" size={20} strokeWidth={1.9} aria-hidden="true" />
              <input
                type="search"
                aria-label="Hae ravintoloita"
                placeholder={SEARCH_PLACEHOLDER}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" aria-label="Tyhjennä haku" onClick={() => setSearchQuery('')}>
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {!searchQuery && (
                <button
                  type="button"
                  className="home-search__filters"
                  aria-label="Suodata ja lajittele ravintolat"
                  onClick={(e) => {
                    // Avaa valintasivun valmiine ehdotuksineen (7.11.2026).
                    e.stopPropagation()
                    setBrowseOpen(true)
                  }}
                >
                  <SlidersHorizontal size={20} strokeWidth={1.9} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          </div>

          {/* Hintalupaus osoiterivin alla (käyttäjä 23.12.2026): yksi tiivis rivi,
              ei korttia eikä ikonia. Linkki avaa lyhyen ohjeen alhaalta. */}
          {/* Rivi poistettu 23.12.2026: tilalla HomeFeedin "Sinä päätät toimituksen hinnan" -osio. */}

          {howSheetOpen && (
            <BottomSheet compact onClose={() => setHowSheetOpen(false)} labelledBy="how-sheet-title">
              {(close) => (
                <div className="how-sheet">
                  <h2 id="how-sheet-title">Näin toimitushinta sovitaan</h2>
                  <ol className="how-sheet__steps">
                    <li><strong>Tee tilaus</strong> Valitse ruoat ja lähetä tilaus normaalisti.</li>
                    <li><strong>Kuljettajat tarjoavat</strong> Lähellä olevat kuljettajat ehdottavat hintaa, 1,99–7,99 €.</li>
                    <li><strong>Sinä päätät</strong> Hyväksy tarjous tai ehdota omaa hintaa.</li>
                  </ol>
                  <button type="button" className="how-sheet__ok" onClick={close}>Selvä</button>
                </div>
              )}
            </BottomSheet>
          )}

          {/* Suodatinpainikkeen valintasivu (käyttäjän pyyntö 7.11.2026): valmiit
              ehdotukset (pikavalinnat ja kategoriat), joista valinta tekee haun. */}
          {browseOpen && (
            <BrowseSheet
              restaurants={allRowRestaurants}
              categories={chipCategories}
              hasAddress={Boolean(deliveryAddress)}
              onClose={() => setBrowseOpen(false)}
              onApply={(filters) => navigate(`/haku?${browseToParams(filters)}`)}
            />
          )}

          <div className="home-cats-wrap" ref={catsWrapRef} hidden={!SHOW_HOME_CATEGORIES}>
            {/* Kategoriat piirrettyinä kuvakkeina vaakarivissä (CATEGORY_TILE_META)
                ja lyhyt nimi yhdellä rivillä (CATEGORY_SHORT_LABELS). Näkyy myös
                työpöydällä 29.10.2026 alkaen headerin alla olleen kategoriapalkin
                (CategoryBar) tilalla - sama ilme kuin puhelimessa. */}
            <nav className="home-cats" ref={catsRef} aria-label="Kategoriat">
              {FLAT_CATEGORY_TILES.map((tile) => (
                <Link
                  key={tile.label}
                  to={tile.href}
                  className="home-cat-tile"
                  aria-label={tile.label}
                >
                  <span className="home-cat-tile__art home-cat-tile__art--icon" aria-hidden="true">
                    <img src={tile.icon} alt="" style={{ '--tile-scale': tile.scale ?? 1 }} />
                  </span>
                  <span className="home-cat-tile__label" aria-hidden="true">
                    {tile.label}
                  </span>
                </Link>
              ))}
            </nav>
            {/* Työpöydällä nuoli rivin oikeassa reunassa. */}
            <button
              type="button"
              className="home-cats__next"
              aria-label="Lisää kategorioita"
              onClick={() => catsRef.current?.scrollBy({ left: catsRef.current.clientWidth * 0.7, behavior: 'smooth' })}
            >
              <ArrowRight size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <nav
            className={`home-pills${pillsVisible ? ' is-visible' : ''}`}
            aria-label="Kategoriat, pikavalinta"
          >
            {FLAT_CATEGORY_TILES.map((tile) => (
              <Link key={tile.label} to={tile.href} className="home-pills__pill">
                <img src={tile.icon} alt="" aria-hidden="true" />
                {tile.label}
              </Link>
            ))}
          </nav>

          {!SHOW_HOME_CONTENT ? (
            // Rakennetaan etusivu osio kerrallaan (23.12.2026): nyt bannerit.
            <HomeFeed
              status={status}
              errorMessage={errorMessage}
              // Rivit tässä järjestyksessä (käyttäjä 23.12.2026).
              groups={['Suosikit', 'free-delivery-row', 'Nopeat', 'Maailma']
                .map((key) => feedGroups.find((group) => group.key === key))
                .filter(Boolean)}
              banners={AD_BANNERS}
              showBanners={activeCategory === ALL}
              showHero={false}
              bannersAfterFirstRow
              showOffers
          orderMode={orderMode}
          pickupOrigin={pickupOrigin}
              allRestaurants={allRowRestaurants}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
            />
          ) : NEW_HOME_FEED ? (
            <HomeFeed
              status={status}
              errorMessage={errorMessage}
              groups={feedGroups}
              banners={AD_BANNERS}
              showBanners={activeCategory === ALL}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
            />
          ) : (
          <>
          {/* Työpöydällä teksti kategorioiden jälkeen (käyttäjän pyyntö 29.10.2026). */}
          <div className="home-intro">
            {/* Sama otsikko kuin työpöydän herossa tervehdyksen tilalla
                (käyttäjän pyyntö 13.11.2026). */}
            <h1>
              Nälkä? <span>Hoidetaan.</span>
            </h1>
            <p>Kuopion ravintolat ovelle. Kuljettajat tarjoavat hinnan, sinä valitset.</p>
          </div>

          {/* Työpöydän ravintolaruudukko suodattimineen (käyttäjän mallikuva
              10.11.2026, ilman kategorioita). Näkyy vain leveillä näytöillä;
              silloin rivit, mainokset ja otsikko piilotetaan (Home.css). */}
          {status === 'ready' && (
            <HomeDesktopGrid
              promoItems={AD_BANNERS}
              // Tarjousosiot (Kovimmat tarjoukset, Ilmaiset kuljetukset) samoihin
              // kohtiin kuin puhelimella (käyttäjän pyyntö 10.11.2026).
              groups={visibleCategoryGroups.flatMap(({ category, title, seeAll, items }, groupIndex) => [
                {
                  key: category,
                  title: title ?? category,
                  seeAllTo:
                    seeAll || category === NEARBY_ROW
                      ? rowPageHref(seeAll ?? 'Lähelläsi', title ?? ROW_TITLES[category] ?? category)
                      : `/kategoria/${categorySlug(category)}`,
                  items,
                },
                // Kovimmat tarjoukset -osio poistettu (käyttäjä 17.12.2026).
                ...(groupIndex === freeDeliveryAfterIndex && freeDeliveryItems.length > 0
                  ? [
                      {
                        key: 'free-delivery-row',
                        title: 'Ilmaiset kuljetukset',
                        seeAllTo: rowPageHref('Ilmainen kuljetus', 'Ilmaiset kuljetukset'),
                        items: freeDeliveryItems,
                        posters: true,
                      },
                    ]
                  : []),
              ])}
              favoriteIds={favoriteIds}
              onToggleFavorite={toggleFavorite}
            />
          )}

          {/* Ravintolaketjujen logot ilman otsikkoa (käyttäjän pyyntö 29.10.2026). */}
          <section
            className={`home-brands${brandsScroll.left ? ' can-scroll-left' : ''}${brandsScroll.right ? ' can-scroll-right' : ''}`}
            aria-label="Ravintolaketjut"
          >
            <div className="home-brands__row" ref={brandsRef} onScroll={updateBrandsScroll}>
              {BRAND_LOGOS.map(({ name, search, logo, pad, bg }) => (
                <Link key={name} to={`/haku?q=${encodeURIComponent(search ?? name)}`} className="home-brand">
                  {/* Logojen lisätila pienennetty samassa suhteessa kuin logot (88 -> 86 px). */}
                  <span
                    className="home-brand__logo"
                    style={pad || bg ? { padding: pad ? Math.round(pad * 0.97) : undefined, background: bg, borderColor: bg } : undefined}
                  >
                    <img src={logo} alt="" />
                  </span>
                  <span className="home-brand__name">{name}</span>
                </Link>
              ))}
            </div>
            {/* Pienet nuolet reunoissa, vain kun sille suunnalle on vieritettävää. */}
            {brandsScroll.left && (
              <button
                type="button"
                className="home-brands__arrow home-brands__arrow--prev"
                aria-label="Edelliset ravintolaketjut"
                onClick={() => brandsRef.current?.scrollBy({ left: -brandsRef.current.clientWidth * 0.7, behavior: 'smooth' })}
              >
                <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
            {brandsScroll.right && (
              <button
                type="button"
                className="home-brands__arrow home-brands__arrow--next"
                aria-label="Lisää ravintolaketjuja"
                onClick={() => brandsRef.current?.scrollBy({ left: brandsRef.current.clientWidth * 0.7, behavior: 'smooth' })}
              >
                <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            )}
          </section>

          {status === 'loading' && <Skeleton variant="rows" label="Haetaan ravintoloita" />}

          {status === 'error' && (
            <p className="state-message state-message--error">Ravintoloiden haku epäonnistui: {errorMessage}</p>
          )}

          {status === 'ready' && visibleCategoryGroups.length === 0 && (
            <p className="state-message">Ei ravintoloita näillä valinnoilla.</p>
          )}

          {/* Erillinen työpöytäruudukko poistettu: kategoriarivit otsikoineen
              näkyvät nyt molemmilla, joten ruudukko olisi sama sisältö toiseen
              kertaan ilman kategoriaotsikoita. Rivit näytetään myös ilman yhtään
              oikeaa ravintolaa (0042 poisti ne) - silloin niissä on pelkät mallit. */}
          {status === 'ready' && visibleCategoryGroups.length > 0 && (
            <div className="category-rows">
              {visibleCategoryGroups.map(
                ({ category, title, seeAll, items }, groupIndex) =>
                  items.length > 0 && (
                    <Fragment key={category}>
                      {/* Tarjouskaruselli heti hakupalkin alla, ennen ensimmäistä riviä (käyttäjän pyyntö
                          4.11.2026). Alkuperäinen malli: käyttäjän mallikuva
                          4.11.2026, korvasi Suositut brändit -rivin; sisältö poistettu, pelkät värikortit): vaalea
                          pohja, otsikko, ehto, koodin kopiointi ja kuva oikealla. */}
                      <section className="category-row" id={`cat-${categorySlug(category)}`}>
                        <div className="category-row__header">
                          <h2 className="category-row__title">{title ?? ROW_TITLES[category] ?? category}</h2>
                          <div className="category-row__actions">
                            {/* Lähelläsi-rivi vie hakuun lähimmästä alkaen (3.11.2026). */}
                            <Link
                              className="category-row__see-all"
                              to={
                                seeAll || category === NEARBY_ROW
                                  ? rowPageHref(seeAll ?? 'Lähelläsi', title ?? ROW_TITLES[category] ?? category)
                                  : `/kategoria/${categorySlug(category)}`
                              }
                              aria-label={`Kaikki: ${title ?? category}`}
                            >
                              {/* Puhelimella pelkkä nuoli harmaalla pallolla (Home.css). */}
                              <span className="category-row__see-all-text">Näytä kaikki</span>
                              <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                            </Link>
                            {/* Nuolet vain työpöydällä - puhelimella rivi pyyhkäistään. */}
                            <button
                              type="button"
                              className="category-row__nav"
                              aria-label={`${category}: edelliset`}
                              onClick={(e) => scrollRow(e, -1)}
                            >
                              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                <path d="M12 4 6 10l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              className="category-row__nav"
                              aria-label={`${category}: seuraavat`}
                              onClick={(e) => scrollRow(e, 1)}
                            >
                              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                <path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        <div className="category-row__scroll">
                          {items.map((restaurant) => (
                            <RestaurantCard
                              key={restaurant.id}
                              restaurant={restaurant}
                              disabled={restaurant.isPlaceholder}
                              isFavorite={favoriteIds.has(restaurant.id)}
                              onToggleFavorite={restaurant.isPlaceholder ? undefined : toggleFavorite}
                            />
                          ))}
                        </div>
                      </section>

                      {/* Bannerikaruselli ensimmäisen rivin jälkeen (käyttäjä 23.12.2026):
                          valmiit kuvat reunasta reunaan, ei tummennusta eikä tekstejä. */}
                      {groupIndex === 0 && activeCategory === ALL && AD_BANNERS.length > 0 && (
                        <section className="home-picks home-picks--banners">
                          <PromoCarousel items={AD_BANNERS} ariaLabel="Mainokset" />
                        </section>
                      )}

                      {/* Kovimmat tarjoukset -osio poistettu (käyttäjä 17.12.2026). */}

                      {groupIndex === freeDeliveryAfterIndex && (
                        <DealsRow
                          title="Ilmaiset kuljetukset"
                          rowId="free-delivery-row"
                          seeAllTo={rowPageHref('Ilmainen kuljetus', 'Ilmaiset kuljetukset')}
                          items={freeDeliveryItems}
                          favoriteIds={favoriteIds}
                          onToggleFavorite={toggleFavorite}
                          onScrollRow={scrollRow}
                        />
                      )}
                    </Fragment>
                  ),
              )}
            </div>
          )}

          {/* Kuvakaruselli sivun alaosassa: suorakulmaiset diat ilman varjoa
              (käyttäjän pyyntö 29.10.2026). */}
          {SHOW_HOME_ADS && (
            <div className="home-promo home-promo--bottom">
              <div className="home-ad">
                {/* Vierivä rata, jossa banneri kerrallaan näkyy useampi - sama idea
                    kuin Woltin nostokarusellissa. Mukana sekä kampanjabannerit että
                    ruokakuvanostot kategorioihin. */}
                <div className="home-ad__track" ref={adTrackRef}>
                  {HOME_ADS.map((ad) => (
                    <article
                      key={ad.id}
                      className={`home-ad__slide home-ad__slide--${ad.kind ?? 'promo'}${ad.cta.search ? ' home-ad__slide--photo' : ''}${ad.code ? ' home-ad__slide--code' : ''}`}
                      style={{ backgroundImage: `url(${ad.img})` }}
                    >
                      <div className="home-ad__content">
                        <span className="home-ad__lead">
                          {ad.lead}
                          {ad.code && <span className="home-ad__code">{ad.code}</span>}
                          {ad.code && ' kassalla'}
                        </span>
                        <strong className="home-ad__title">{ad.title}</strong>
                        {ad.cta.search ? (
                          <Link to={`/haku?q=${encodeURIComponent(ad.cta.search)}`} className="home-ad__cta">
                            Tilaa nyt <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className={`home-ad__cta${ad.cta.light ? ' home-ad__cta--light' : ''}`}
                            onClick={scrollToRestaurants}
                          >
                            Tilaa nyt <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>

                {/* Nuolet vain työpöydällä (piilotettu CSS:llä kapealla) - puhelimella
                    pyyhkäisy ja pallot riittävät. */}
                <button
                  type="button"
                  className="home-ad__arrow home-ad__arrow--prev"
                  aria-label="Edellinen mainos"
                  onClick={() => setAdIndex((i) => (i - 1 + HOME_ADS.length) % HOME_ADS.length)}
                >
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M12 4 6 10l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="home-ad__arrow home-ad__arrow--next"
                  aria-label="Seuraava mainos"
                  onClick={() => setAdIndex((i) => (i + 1) % HOME_ADS.length)}
                >
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="m8 4 6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              <div className="home-ad__dots">
                {HOME_ADS.map((ad, i) => (
                  <button
                    key={ad.id}
                    type="button"
                    className={`home-ad__dot${i === adIndex ? ' home-ad__dot--active' : ''}`}
                    aria-label={`Mainos ${i + 1}/${HOME_ADS.length}`}
                    aria-current={i === adIndex}
                    onClick={() => setAdIndex(i)}
                  />
                ))}
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </main>

      {/* Vahvistus tilaustavan vaihdosta (käyttäjä 23.12.2026). */}
      {modeToast && (
        <div className="hm-toast" role="status">
          {modeToast}
        </div>
      )}

      {/* Footer takaisin uuden etusivun alle (käyttäjä 23.12.2026). */}
      <Footer />
      {!searchOpen && <AdBar />}
    </div>
  )
}

export default Home
