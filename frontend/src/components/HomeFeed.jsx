import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import PosterCard from './PosterCard.jsx'
import BottomSheet from './BottomSheet.jsx'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { formatEta } from '../lib/delivery.js'
import { DELIVERY_BID } from '../lib/deliveryTime.js'
import { formatPrice } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { offerBadge } from '../lib/offers.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { formatDistance, restaurantDistanceKm } from '../lib/distance.js'

// Noutotila (käyttäjä 23.12.2026): kortit näyttävät etäisyyden ja valmistusajan
// toimitustiedon sijaan. origin = osoite, josta etäisyydet lasketaan.
const PickupContext = createContext({ pickup: false, origin: null })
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

function FeedCard({ restaurant, isFavorite, onToggleFavorite }) {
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
  const { pickup, origin } = useContext(PickupContext)
  const distance = pickup ? formatDistance(restaurantDistanceKm(restaurant, origin)) : null

  const eta = pickup ? (minutes ? `Valmis ${minutes} min` : null) : formatEta(minutes)
  const badge = offerBadge(restaurant)
  const percent = badge ? String(badge.value).replace(/[^0-9]/g, '') : ''
  // Kortti käyttäjän mallikuvan mukaan (23.12.2026): nimi, toimitusmaksu,
  // arvio · aika.
  const fee = freeDelivery ? formatPrice(0) : `alk. ${formatPrice(CHEAPEST_COURIER_CENTS)}`
  const metaLabel = (pickup
    ? [distance ? `Nouto, ${distance}` : "Nouto", eta]
    : [eta && `Toimitusaika ${eta}`, freeDelivery ? "ilmainen toimitus" : `kuljettajat alkaen ${formatPrice(CHEAPEST_COURIER_CENTS)}`])
    .filter(Boolean)
    .join(', ')
  const closed = isOpen === false

  const Wrapper = isPlaceholder ? 'div' : Link
  const wrapperProps = isPlaceholder ? { 'aria-disabled': true } : { to: `/ravintola/${id}` }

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
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
          />
        ) : (
          <RestaurantAvatarPlaceholder name={name} />
        )}
        {percent && <span className="hf-card__offer">−{percent} % valituista</span>}
        {closed && <span className="hf-card__closed">Suljettu</span>}
        {onToggleFavorite && !isPlaceholder && (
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
            <Heart size={16} strokeWidth={2.2} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
        )}
      </div>
      <h3 className="hf-card__name">{name}</h3>
      <p className="hf-card__meta" aria-label={metaLabel}>
        {/* Ilmainen toimitus omana tekstinään (käyttäjä 23.12.2026). */}
        {/* "Kuljettajat alk." kertoo, että kuljettajat tarjoavat hinnan (käyttäjä 23.12.2026). */}
        {pickup ? (
          <span aria-hidden="true">{distance ? `Nouto · ${distance}` : "Nouto"}</span>
        ) : freeDelivery ? (
          <span className="hf-card__free" aria-hidden="true">Ilmainen toimitus</span>
        ) : (
          <span aria-hidden="true">Kuljettajat {fee}</span>
        )}
      </p>
      {(rating != null || eta) && (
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

// Kuljettajat ja hinnat (käyttäjä 23.12.2026). DEMO: kuvitteelliset kuljettajat,
// hinnat ja kuvat (public/demo-couriers, randomuser.me) vain ulkoasua varten.
// ENNEN JULKAISUA vaihdettava oikeaan tietoon tai osio piilotettava: keksityt
// tiedot olisivat kuluttajalain kannalta harhaanjohtavia.
const DEMO_COURIERS = [
  { name: 'Mikko', reviews: 128, photo: '/demo-couriers/mikko.jpg', priceCents: 290, rating: '4,9', vehicle: 'Pyörä', deliveries: 412, since: '2025' },
  { name: 'Sara', reviews: 96, photo: '/demo-couriers/sara.jpg', priceCents: 340, rating: '4,8', vehicle: 'Auto', deliveries: 268, since: '2026' },
  { name: 'Ville', reviews: 54, photo: '/demo-couriers/ville.jpg', priceCents: 250, rating: '4,7', vehicle: 'Mopo', deliveries: 157, since: '2026' },
  { name: 'Aino', reviews: 31, photo: '/demo-couriers/aino.jpg', priceCents: 390, rating: '5,0', vehicle: 'Auto', deliveries: 89, since: '2026' },
  { name: 'Jere', reviews: 117, photo: '/demo-couriers/jere.jpg', priceCents: 220, rating: '4,6', vehicle: 'Pyörä', deliveries: 334, since: '2025' },
  { name: 'Emma', reviews: 72, photo: '/demo-couriers/emma.jpg', priceCents: 320, rating: '4,9', vehicle: 'Mopo', deliveries: 201, since: '2025' },
].map((courier) => ({ ...courier, price: formatPrice(courier.priceCents) }))

// Ravintolakortin "Kuljettajat alk." = halvimman saatavilla olevan kuljettajan
// hinta (DEMO: yllä oleva lista; oikeassa datassa aktiivisten kuljettajien hinnat).
const CHEAPEST_COURIER_CENTS = DEMO_COURIERS.length
  ? Math.min(...DEMO_COURIERS.map((courier) => courier.priceCents))
  : DELIVERY_BID.minCents

// Kuljettajakortti (23.12.2026): neliökuva ilman tekstiä, nimi, hinta ja
// arvio kuvan alla. Kuvan puuttuessa nimikirjain harmaalla pohjalla.
function CourierCard({ courier, onOpen }) {
  const [broken, setBroken] = useState(false)
  const showPhoto = courier.photo && !broken
  return (
    <button type="button" className="hf-courier" onClick={() => onOpen(courier)} aria-label={`${courier.name}, alkaen ${courier.price}, arvio ${courier.rating}, ${courier.vehicle}`}>
      <span className="hf-courier__media">
        {showPhoto ? (
          <img className="hf-courier__photo" src={courier.photo} alt="" loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <span className="hf-courier__initial" aria-hidden="true">{courier.name.charAt(0)}</span>
        )}
      </span>
      <span className="hf-courier__name">{courier.name}</span>
      <span className="hf-courier__price">alk. {courier.price}</span>
      <span className="hf-courier__meta">
        {courier.rating} ★ · {courier.vehicle}
      </span>
    </button>
  )
}

function CourierSheet({ courier, onClose }) {
  return (
    <BottomSheet compact onClose={onClose} labelledBy="hf-courier-sheet-title">
      {(close) => (
        <div className="hf-courier-sheet">
          <img className="hf-courier-sheet__photo" src={courier.photo} alt="" />
          <h2 id="hf-courier-sheet-title">{courier.name}</h2>
          <p className="hf-courier-sheet__meta">
            {courier.rating} ★ · {courier.vehicle} · {courier.deliveries} toimitusta
          </p>
          <dl className="hf-courier-sheet__facts">
            <div>
              <dt>Toimitus alkaen</dt>
              <dd>{courier.price}</dd>
            </div>
            <div>
              <dt>Bidropissa</dt>
              <dd>vuodesta {courier.since}</dd>
            </div>
          </dl>
          <button type="button" className="hf-courier-sheet__choose" onClick={close}>
            Valitse kuljettajaksi
          </button>
        </div>
      )}
    </BottomSheet>
  )
}

function CouriersRow() {
  const [open, setOpen] = useState(null)
  return (
    <>
      <FeedRow title="Kuljettajat ja hinnat" subtitle="Valitse kuljettaja ja hinta itse" variant="couriers" arrowScrolls>
        {DEMO_COURIERS.map((courier) => (
          <CourierCard key={courier.name} courier={courier} onOpen={setOpen} />
        ))}
      </FeedRow>
      {open && <CourierSheet courier={open} onClose={() => setOpen(null)} />}
    </>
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

function AllRestaurants({ restaurants, favoriteIds, onToggleFavorite }) {
  const { pickup, origin } = useContext(PickupContext)
  const sorts = allSortsFor(pickup, origin)
  const [sortId, setSortId] = useState(sorts[0].id)
  const [shown, setShown] = useState(ALL_PAGE)
  const sorted = useMemo(() => {
    const sort = sorts.find((s) => s.id === sortId) ?? sorts[0]
    return [...restaurants].sort(
      (a, b) => Number(a.is_open === false) - Number(b.is_open === false) || sort.compare(a, b),
    )
  }, [restaurants, sortId])

  if (restaurants.length === 0) return null

  return (
    <section className="hf-all" aria-labelledby="hf-all-title">
      <StickyCategories />
      <div className="hf-row__head">
        <h2 className="hf-row__title" id="hf-all-title">
          Kaikki ravintolat
        </h2>
        <span className="hf-all__count">
          {restaurants.length} {restaurants.length === 1 ? 'ravintola' : 'ravintolaa'}
        </span>
      </div>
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
  showActiveCouriers = false,
  allRestaurants = [],
  // orderMode "pickup": noutonäkymä; pickupOrigin = osoite etäisyyksille.
  orderMode = "delivery",
  pickupOrigin = null,
}) {
  const pickup = orderMode === "pickup"
  const pickupValue = useMemo(() => ({ pickup, origin: pickupOrigin }), [pickup, pickupOrigin])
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

  return (
    <PickupContext.Provider value={pickupValue}>
    <div className="hf">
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

      {status === 'ready' &&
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
            {groupIndex === 0 && showActiveCouriers && !pickup && <CouriersRow />}
            {groupIndex === 0 && !bannersFirst && (
              <FeedBanners items={bannerItems} restaurants={allRestaurants} placement={bannersAfterFirstRow ? "after" : "inline"} />
            )}
          </div>
        ))}

      {status === 'ready' && (
        <AllRestaurants key={orderMode} restaurants={allRestaurants} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} />
      )}
    </div>
    </PickupContext.Provider>
  )
}

export default HomeFeed
