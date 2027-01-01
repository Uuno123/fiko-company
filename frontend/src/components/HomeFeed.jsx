import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Heart, Tag } from 'lucide-react'
import ScrollUpArrow from './ScrollUpArrow.jsx'
import PosterCard from './PosterCard.jsx'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { formatEta } from '../lib/delivery.js'
import { formatPrice, restaurantTitle } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { listPageHref } from '../lib/listPage.js'
import { offerBadge } from '../lib/offers.js'
import { cardLogoFor } from '../lib/brandLogos.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { formatDistance, restaurantDistanceKm } from '../lib/distance.js'
import { CHEAPEST_COURIER_CENTS } from '../lib/demoCouriers.js'

// Noutotila (käyttäjä 23.12.2026): kortit näyttävät etäisyyden ja valmistusajan
// toimitustiedon sijaan. origin = osoite, josta etäisyydet lasketaan.
export const PickupContext = createContext({ pickup: false, origin: null })
import './HomeFeed.css'

// Etusivun sisältö headerin ja kategorioiden alla (uusi ulkoasu 23.12.2026).
// Yksi responsiivinen toteutus puhelimelle ja työpöydälle, omat tyylit
// HomeFeed.css:ssä (hf-luokat), joihin vanhat etusivun tyylit eivät osu.
//
// groups: [{ key, title, seeAllTo, items, posters? }]
// banners: [{ id, image, alt, title, description, sponsored, href? }]

const BANNER_ROTATE_MS = 5000
const MOBILE_QUERY = '(max-width: 780px)'

// Vierityksen reunat: nuolet himmenevät, kun reuna tulee vastaan.
function useScroller() {
  const ref = useRef(null)
  const [edges, setEdges] = useState({ prev: false, next: false })

  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    const prev = el.scrollLeft > 4
    const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setEdges((current) => (current.prev === prev && current.next === next ? current : { prev, next }))
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [update])

  const scrollByPage = (direction) => {
    const el = ref.current
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' })
  }

  return { ref, edges, update, scrollByPage }
}

// arrowScrolls: ei Näytä kaikki -sivua; puhelimen nuolinappi vierittää riviä.
function FeedRow({ title, subtitle, seeAllTo, variant, arrowScrolls = false, children }) {
  const scroller = useScroller()
  return (
    <section className={`hf-row${variant ? ` hf-row--${variant}` : ''}`} aria-label={title}>
      <div className="hf-row__head">
        {subtitle ? (
          <div className="hf-row__titles">
            <h2 className="hf-row__title">{title}</h2>
            <p className="hf-row__sub">{subtitle}</p>
          </div>
        ) : (
          <h2 className="hf-row__title">{title}</h2>
        )}
        <div className="hf-row__actions">
          {seeAllTo && (
            <Link to={seeAllTo} className="hf-row__all" aria-label={`Näytä kaikki: ${title}`}>
              <span className="hf-row__all-text">Näytä kaikki</span>
              <span className="hf-row__all-icon" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2.2} />
              </span>
            </Link>
          )}
          {!seeAllTo && arrowScrolls && (
            <button type="button" className="hf-row__all" aria-label={`${title}: seuraavat`} onClick={() => scroller.scrollByPage(1)}>
              <span className="hf-row__all-icon" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2.2} />
              </span>
            </button>
          )}
          <button
            type="button"
            className="hf-round hf-row__nav"
            aria-label={`${title}: edelliset`}
            disabled={!scroller.edges.prev}
            onClick={() => scroller.scrollByPage(-1)}
          >
            <ArrowLeft size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="hf-round hf-row__nav"
            aria-label={`${title}: seuraavat`}
            disabled={!scroller.edges.next}
            onClick={() => scroller.scrollByPage(1)}
          >
            <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="hf-row__track" ref={scroller.ref} onScroll={scroller.update}>
        {children}
      </div>
    </section>
  )
}

// Käytössä myös hakusivulla (SearchResults), jotta kortit ovat samat kuin etusivulla.
// Kortin logo (käyttäjä 1.1.2027): ravintolan lataama logo, sitten tunnettu logo
// (lib/brandLogos.js), muuten nimikirjaimet. Paikat ja yleissanat eivät kuulu kirjaimiin.
const LOGO_SKIP_WORDS = /^(kuopio|matkus|apaja|carlson|tori|kauppakatu|puijonkatu|vuorikatu|tehdaskatu|restaurant|ravintola)$/i

function logoInitials(name) {
  const words = (name ?? '').split(/[^\p{L}\p{N}']+/u).filter(Boolean)
  const own = words.filter((word) => !LOGO_SKIP_WORDS.test(word))
  return (own.length > 0 ? own : words).slice(0, 2).map((word) => word[0].toUpperCase()).join('')
}

function CardLogo({ restaurant }) {
  const logo = restaurant.logo_url ? { src: restaurant.logo_url, full: true } : cardLogoFor(restaurant.name)
  return (
    <span className={`hf-card__logo${logo?.full ? ' is-full' : ''}`} style={logo?.bg ? { background: logo.bg } : undefined} aria-hidden="true">
      {logo ? <img src={logo.src} alt="" /> : logoInitials(restaurant.name)}
    </span>
  )
}

export function FeedCard({ restaurant, isFavorite, onToggleFavorite }) {
  const {
    id,
    name,
    image_url: imageUrl,
    is_open: isOpen,
    rating,
    free_delivery: freeDelivery,
    pickup_estimate_minutes: minutes,
    isPlaceholder,
  } = restaurant
  const [loaded, setLoaded] = useState(false)
  const { pickup, origin, wide } = useContext(PickupContext)
  const distance = pickup ? formatDistance(restaurantDistanceKm(restaurant, origin)) : null

  const eta = pickup ? (minutes ? `Valmis ${minutes} min` : null) : formatEta(minutes)
  const badge = offerBadge(restaurant)
  const percent = badge ? String(badge.value).replace(/[^0-9]/g, '') : ''
  // Kortti käyttäjän mallikuvan mukaan (23.12.2026): nimi, toimitusmaksu,
  // arvio · aika.
  const fee = freeDelivery ? formatPrice(0) : `alk. ${formatPrice(CHEAPEST_COURIER_CENTS)}`
  const metaLabel = (pickup
    ? [distance ? `Nouto, ${distance}` : "Nouto", eta]
    : [eta && `Toimitusaika ${eta}`, freeDelivery ? "ilmainen toimitus" : `toimitus alkaen ${formatPrice(CHEAPEST_COURIER_CENTS)}`])
    .filter(Boolean)
    .join(', ')
  const closed = isOpen === false
  // Lappu vain oikeissa alennuksissa (käyttäjä 1.1.2027: lappuja noin 30 % korteista).
  // Ilmainen toimitus näkyy tietorivillä "Toimitus 0,00 €".
  const offerText = percent ? `−${percent} % valituista` : null

  const Wrapper = isPlaceholder ? 'div' : Link
  const wrapperProps = isPlaceholder ? { 'aria-disabled': true } : { to: `/ravintola/${id}` }

  // Leveissä korteissa sydän on kaikissa, myös esimerkkiravintoloissa (käyttäjä 1.1.2027).
  const favoriteButton = onToggleFavorite && (wide || !isPlaceholder) && (
    <button
      type="button"
      className={`hf-card__fav${isFavorite ? ' is-active' : ''}`}
      aria-label={isFavorite ? `Poista ${name} suosikeista` : `Lisää ${name} suosikkeihin`}
      aria-pressed={isFavorite}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onToggleFavorite(id)
      }}
    >
      <Heart size={wide ? 20 : 16} strokeWidth={wide ? 2 : 2.2} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  )
  const delivery = pickup ? (
    <span aria-hidden="true">{distance ? `Nouto · ${distance}` : "Nouto"}</span>
  ) : freeDelivery && !wide ? (
    <span className="hf-card__free" aria-hidden="true">Ilmainen toimitus</span>
  ) : (
    <span aria-hidden="true">Toimitus {fee}</span>
  )

  return (
    <Wrapper className={`hf-card${closed ? ' is-closed' : ''}`} {...wrapperProps}>
      <div className="hf-card__media">
        {imageUrl ? (
          <img
            ref={(el) => {
              if (el?.complete) setLoaded(true)
            }}
            className={loaded ? 'is-loaded' : undefined}
            src={imageUrl}
            style={restaurant.image_position ? { objectPosition: restaurant.image_position } : undefined}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
          />
        ) : (
          <RestaurantAvatarPlaceholder name={name} />
        )}
        {offerText && (
          <span className="hf-card__offer">
            {wide && (
              <span className="hf-card__offer-icon" aria-hidden="true">
                <Tag size={13} strokeWidth={2.2} fill="currentColor" />
              </span>
            )}
            {offerText}
          </span>
        )}
        {wide && <CardLogo restaurant={restaurant} />}
        {closed && <span className="hf-card__closed">Suljettu</span>}
        {!wide && favoriteButton}
      </div>
      {wide ? (
        <div className="hf-card__top">
          <h3 className="hf-card__name">{restaurantTitle(name)}</h3>
          {favoriteButton}
        </div>
      ) : (
        <h3 className="hf-card__name">{restaurantTitle(name)}</h3>
      )}
      {/* "Toimitus alk." (käyttäjä 31.12.2026; ennen "Kuljettajat alk."). Leveässä kortissa kaikki yhdellä rivillä. */}
      {!wide && (
        <p className="hf-card__meta" aria-label={metaLabel}>
          {delivery}
        </p>
      )}
      {(wide || rating != null || eta) && (
        <p className="hf-card__rating">
          {rating != null && (
            <>
              <span className="hf-card__score" aria-label={`Arvio ${formatStars(rating)}, ${roundedReviewCount(reviewCountFor(restaurant))} arviota`}>
                {formatStars(rating)}
              </span>
              <svg className="hf-card__star" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M12 2.5l2.94 6.1 6.56.8-4.84 4.6 1.24 6.6L12 17.4l-5.9 3.2 1.24-6.6L2.5 9.4l6.56-.8z" />
              </svg>
              <span className="hf-card__count" aria-hidden="true">({roundedReviewCount(reviewCountFor(restaurant))})</span>
            </>
          )}
          {eta && <span className="hf-card__eta">{rating != null ? ' · ' : ''}{eta}</span>}
          {wide && (rating != null || eta) && <span className="hf-card__dot"> · </span>}
          {wide && <span className="hf-card__delivery">{delivery}</span>}
        </p>
      )}
    </Wrapper>
  )
}

// Bannerin linkki suoraan ravintolan sivulle (käyttäjä 23.12.2026): ravintola
// haetaan nimellä listasta; jos sitä ei löydy, haku nimellä kuten ennen.
function bannerHref(item, restaurants) {
  if (item.href) return item.href
  const title = item.title.toLowerCase()
  const match = restaurants.find((r) => !r.isPlaceholder && r.id && r.name?.toLowerCase().startsWith(title))
  return match ? `/ravintola/${match.id}` : `/haku?q=${encodeURIComponent(item.title)}`
}

function FeedBanners({ items, placement, restaurants = [] }) {
  const scroller = useScroller()
  const indexRef = useRef(0)
  const pausedRef = useRef(false)
  const count = items.length

  const goTo = (target) => {
    const el = scroller.ref.current
    const slide = el?.children[target]
    if (el && slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft || 0), behavior: 'smooth' })
  }

  const onScroll = () => {
    scroller.update()
    const el = scroller.ref.current
    const slide = el?.children[0]
    if (!el || !slide) return
    const step = slide.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0)
    const current = Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / step)))
    indexRef.current = current
  }

  // Puhelimella vaihtuu itsestään; ei liikettä, kun sormi tai hiiri on päällä,
  // sivu on taustalla tai käyttäjä on pyytänyt vähemmän liikettä.
  useEffect(() => {
    if (count < 2) return undefined
    if (!window.matchMedia(MOBILE_QUERY).matches) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = setInterval(() => {
      if (pausedRef.current || document.hidden) return
      goTo((indexRef.current + 1) % count)
    }, BANNER_ROTATE_MS)
    return () => clearInterval(timer)
    // goTo lukee vain refiä
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count])

  if (count === 0) return null

  return (
    <section className={`hf-banners hf-banners--${placement}`} aria-label="Mainokset">
      <div
        className="hf-banners__track"
        ref={scroller.ref}
        onScroll={onScroll}
        onPointerEnter={() => (pausedRef.current = true)}
        onPointerLeave={() => (pausedRef.current = false)}
        onTouchStart={() => (pausedRef.current = true)}
        onTouchEnd={() => (pausedRef.current = false)}
      >
        {items.map((item) => (
          <Link
            key={item.id}
            to={bannerHref(item, restaurants)}
            className="hf-banner"
          >
            <img src={item.image} alt={item.alt ?? ''} loading="lazy" decoding="async" />
            <span className="hf-banner__shade" aria-hidden="true" />
            <span className="hf-banner__text">
              {/* RAVINTOLA-merkintä poistettu (käyttäjä 23.12.2026). */}
              <strong className="hf-banner__title">{item.title}</strong>
              {item.description && <span className="hf-banner__desc">{item.description}</span>}
              {/* Sponsoroitu-teksti poistettu (käyttäjä 23.12.2026). */}
            </span>
          </Link>
        ))}
      </div>
      {/* Sivupisteet poistettu (käyttäjä 23.12.2026). */}
    </section>
  )
}

// Kaikki ravintolat -lista (käyttäjä 23.12.2026): lajittelu, määrä,
// 12 kerrallaan. Suljetut aina loppuun.
const ALL_SORTS = [
  { id: 'popular', label: 'Suosituimmat', compare: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) },
  {
    id: 'fast',
    label: 'Nopeimmat',
    compare: (a, b) => (a.pickup_estimate_minutes ?? 99) - (b.pickup_estimate_minutes ?? 99),
  },
  {
    id: 'free',
    label: 'Ilmainen toimitus',
    compare: (a, b) => Number(Boolean(b.free_delivery)) - Number(Boolean(a.free_delivery)) || (b.rating ?? 0) - (a.rating ?? 0),
  },
]
const ALL_PAGE = 12

// Noudossa lähin ensin, eikä ilmaista toimitusta (ei koske noutoa).
function allSortsFor(pickup, origin) {
  if (!pickup) return ALL_SORTS
  const near = {
    id: "near",
    label: "Lähimmät",
    compare: (a, b) => (restaurantDistanceKm(a, origin) ?? 99) - (restaurantDistanceKm(b, origin) ?? 99),
  }
  return [near, ...ALL_SORTS.filter((s) => s.id !== "free")]
}


// Ravintolat, joissa on tarjous (käyttäjä 25.12.2026: kuljettajarivin tilalle).
// Ylimmän rivin ravintolat jätetään pois, jotta sama kortti ei toistu heti.
function OffersRow({ restaurants, exclude, favoriteIds, onToggleFavorite }) {
  const shown = new Set(exclude.map((r) => r.name))
  const { wide } = useContext(PickupContext)
  const offers = restaurants.filter((r) => r.is_open !== false && !shown.has(r.name) && offerBadge(r))
  // Leveissä korteissa logolliset ravintolat ensin (käyttäjä 1.1.2027), muuten sama järjestys.
  const hasLogo = (r) => Boolean(r.logo_url || cardLogoFor(r.name))
  const items = (wide ? [...offers.filter(hasLogo), ...offers.filter((r) => !hasLogo(r))] : offers).slice(0, 12)
  if (items.length === 0) return null
  return (
    <FeedRow title="Tarjoukset juuri nyt" seeAllTo={listPageHref('Tarjoukset', 'Tarjoukset juuri nyt')}>
      {items.map((restaurant) => (
        <FeedCard
          key={restaurant.id ?? restaurant.name}
          restaurant={restaurant}
          isFavorite={favoriteIds?.has(restaurant.id)}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </FeedRow>
  )
}

// Kategoriat kiinnittyvät yläreunaan, kun Kaikki ravintolat -lista on näkyvissä
// (käyttäjä 23.12.2026). Palkki on listan sisällä position: sticky, joten se
// pysyy ylhäällä vain listan alueella. top = kiinnittyvän yläosan korkeus:
// puhelimella osoiterivi (.home-sticky-top), työpöydällä header.
function useStickyOffset() {
  const [offset, setOffset] = useState(0)
  useEffect(() => {
    const measure = () => {
      const mobileTop = document.querySelector(".home-sticky-top")
      const header = document.querySelector(".site-header")
      const el = mobileTop && mobileTop.offsetParent !== null && getComputedStyle(mobileTop).position === "sticky" ? mobileTop : header
      setOffset(el ? el.offsetHeight : 0)
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [])
  return offset
}

function StickyCategories() {
  const top = useStickyOffset()
  return (
    <nav className="hf-stickycats" style={{ top }} aria-label="Kategoriat">
      <div className="hf-stickycats__track">
        {FLAT_CATEGORY_TILES.map((tile) => (
          <Link key={tile.label} to={tile.href} className="hf-stickycats__pill">
            <img src={tile.icon} alt="" aria-hidden="true" />
            {tile.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}

function AllRestaurants({ restaurants, favoriteIds, onToggleFavorite, title = "Kaikki ravintolat", filtered = false, onClear }) {
  const { pickup, origin, wide } = useContext(PickupContext)
  const sorts = allSortsFor(pickup, origin)
  const [sortId, setSortId] = useState(sorts[0].id)
  const [shown, setShown] = useState(ALL_PAGE)
  const sectionRef = useRef(null)
  const sorted = useMemo(() => {
    const sort = sorts.find((s) => s.id === sortId) ?? sorts[0]
    return [...restaurants].sort(
      (a, b) => Number(a.is_open === false) - Number(b.is_open === false) || sort.compare(a, b),
    )
  }, [restaurants, sortId])

  if (restaurants.length === 0) return null

  return (
    <section className="hf-all" aria-labelledby="hf-all-title" ref={sectionRef}>
      {wide && <ScrollUpArrow targetRef={sectionRef} />}
      <StickyCategories />
      <div className="hf-row__head">
        <h2 className="hf-row__title" id="hf-all-title">
          {title}
        </h2>
        <span className="hf-all__count">
          {restaurants.length} {restaurants.length === 1 ? 'tulos' : 'tulosta'}
        </span>
        {filtered && onClear && (
          <button type="button" className="hf-clear" onClick={onClear}>
            Tyhjennä
          </button>
        )}
      </div>
      {/* Pääsivulla suodattimet ovat vain sivun yläosassa (käyttäjä 1.1.2027). */}
      {!filtered && !wide && (
        <div className="hf-all__sorts" role="group" aria-label="Lajittele ravintolat">
          {sorts.map((sort) => (
            <button
              key={sort.id}
              type="button"
              className={`hf-chip${sort.id === sortId ? ' is-active' : ''}`}
              aria-pressed={sort.id === sortId}
              onClick={() => {
                setSortId(sort.id)
                setShown(ALL_PAGE)
              }}
            >
              {sort.label}
            </button>
          ))}
        </div>
      )}
      <div className="hf-all__grid">
        {sorted.slice(0, shown).map((restaurant) => (
          <FeedCard
            key={restaurant.id}
            restaurant={restaurant}
            isFavorite={favoriteIds?.has(restaurant.id)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
      {shown < sorted.length && (
        <button type="button" className="hf-all__more" onClick={() => setShown((n) => n + ALL_PAGE)}>
          Näytä lisää ({sorted.length - shown})
        </button>
      )}
    </section>
  )
}

function FeedSkeleton() {
  return (
    <div className="hf-skeleton" role="status" aria-label="Haetaan ravintoloita">
      {[0, 1].map((row) => (
        <div className="hf-row" key={row}>
          <div className="hf-row__head">
            <span className="hf-skeleton__bar hf-skeleton__bar--title" />
          </div>
          <div className="hf-row__track">
            {[0, 1, 2, 3, 4].map((card) => (
              <div className="hf-card" key={card}>
                <span className="hf-card__media hf-skeleton__block" />
                <span className="hf-skeleton__bar hf-skeleton__bar--name" />
                <span className="hf-skeleton__bar hf-skeleton__bar--meta" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// showHero: työpöydän iso otsikko. bannersFirst: bannerit heti kategorioiden
// alla myös puhelimella (käytössä, kun rivejä ei vielä näytetä, 23.12.2026).
function HomeFeed({
  status,
  errorMessage,
  groups = [],
  banners = [],
  favoriteIds,
  onToggleFavorite,
  showBanners = true,
  showHero = true,
  bannersFirst = false,
  // bannersAfterFirstRow: bannerit ensimmäisen rivin alla kaikilla leveyksillä (23.12.2026).
  bannersAfterFirstRow = false,
  showOffers = false,
  // wideCards: puhelimen pääsivun leveät kortit (käyttäjän mallikuva 1.1.2027).
  wideCards = false,
  // boxCards: samat kortit pieninä neliöinä (versio /kokeilu).
  boxCards = false,
  // listTitle: pikasuodatin päällä (HomeFilterChips) -> vain suodatettu lista tällä otsikolla,
  // ei rivejä eikä bannereita. listEmptyText: teksti, kun lista on tyhjä.
  listTitle = null,
  listEmptyText = null,
  // onClearList: "Tyhjennä" suodatetun listan otsikon vieressä (käyttäjä 1.1.2027).
  onClearList,
  allRestaurants = [],
  // orderMode "pickup": noutonäkymä; pickupOrigin = osoite etäisyyksille.
  orderMode = "delivery",
  pickupOrigin = null,
}) {
  const pickup = orderMode === "pickup"
  const pickupValue = useMemo(() => ({ pickup, origin: pickupOrigin, wide: wideCards }), [pickup, pickupOrigin, wideCards])
  // Noudossa toimitusosiot pois ja ensimmäiseksi lähimmät ravintolat.
  const modeGroups = useMemo(() => {
    if (!pickup) return groups
    const nearest = allRestaurants
      .filter((r) => r.is_open !== false)
      .map((r) => ({ r, km: restaurantDistanceKm(r, pickupOrigin) ?? 99 }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 12)
      .map(({ r }) => r)
    return [{ key: "nearest", title: "Lähimmät ravintolat", items: nearest }, ...groups.filter((g) => !g.posters && g.key !== "free-delivery-row")]
  }, [pickup, groups, allRestaurants, pickupOrigin])
  const visibleGroups = modeGroups.filter((group) => group.items.length > 0)
  const bannerItems = showBanners ? banners : []
  // Puhelimen pääsivulla kolme korttiriviä ennen banneria: suosikit, tarjoukset ja
  // ilmaiset kuljetukset (käyttäjä 1.1.2027). Muualla banneri ensimmäisen ryhmän jälkeen.
  const bannerGroupIndex = wideCards ? Math.min(1, visibleGroups.length - 1) : 0

  return (
    <PickupContext.Provider value={pickupValue}>
    <div className={`hf${wideCards ? ' hf--wide' : ''}${boxCards ? ' hf--box' : ''}`}>
      {showHero && (
      <div className="hf-hero">
        <h1 className="hf-hero__title">
          Nälkä? <span>Hoidetaan.</span>
        </h1>
        <p className="hf-hero__lead">Kuopion ravintolat ovelle. Kuljettajat tarjoavat hinnan, sinä valitset.</p>
      </div>
      )}

      {/* Työpöydällä bannerit otsikon alla, puhelimella ensimmäisen rivin jälkeen. */}
      {!bannersAfterFirstRow && <FeedBanners items={bannerItems} restaurants={allRestaurants} placement={bannersFirst ? 'first' : 'top'} />}

      {status === 'loading' && groups.length > 0 && <FeedSkeleton />}

      {status === 'error' && <p className="hf-state hf-state--error">Ravintoloiden haku epäonnistui: {errorMessage}</p>}

      {status === 'ready' && groups.length > 0 && visibleGroups.length === 0 && <p className="hf-state">Ei ravintoloita näillä valinnoilla.</p>}

      {status === 'ready' && listTitle && allRestaurants.length === 0 && (
        <p className="hf-state">
          {listEmptyText}{' '}
          {onClearList && (
            <button type="button" className="hf-clear hf-clear--inline" onClick={onClearList}>
              Näytä kaikki
            </button>
          )}
        </p>
      )}

      {status === 'ready' &&
        !listTitle &&
        visibleGroups.map((group, groupIndex) => (
          <div className="hf-group" key={group.key}>
            <FeedRow title={group.title} seeAllTo={group.seeAllTo} variant={group.posters ? 'posters' : undefined}>
              {group.posters
                ? group.items.map((restaurant) => (
                    <PosterCard key={restaurant.id} restaurant={restaurant} disabled={restaurant.isPlaceholder} />
                  ))
                : group.items.map((restaurant) => (
                    <FeedCard
                      key={restaurant.id}
                      restaurant={restaurant}
                      isFavorite={favoriteIds?.has(restaurant.id)}
                      onToggleFavorite={onToggleFavorite}
                    />
                  ))}
            </FeedRow>
            {groupIndex === 0 && showOffers && (
              <OffersRow restaurants={allRestaurants} exclude={group.items} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} />
            )}
            {groupIndex === bannerGroupIndex && !bannersFirst && (
              <FeedBanners items={bannerItems} restaurants={allRestaurants} placement={bannersAfterFirstRow ? "after" : "inline"} />
            )}
          </div>
        ))}

      {status === 'ready' && (
        <AllRestaurants key={`${orderMode}-${listTitle ?? ""}`} title={listTitle ?? undefined} filtered={Boolean(listTitle)} onClear={onClearList} restaurants={allRestaurants} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} />
      )}
    </div>
    </PickupContext.Provider>
  )
}

export default HomeFeed
