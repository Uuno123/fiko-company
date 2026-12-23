import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Heart } from 'lucide-react'
import PosterCard from './PosterCard.jsx'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { formatEta } from '../lib/delivery.js'
import { DELIVERY_BID } from '../lib/deliveryTime.js'
import { formatPrice } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { offerBadge } from '../lib/offers.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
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

function FeedRow({ title, seeAllTo, variant, children }) {
  const scroller = useScroller()
  return (
    <section className={`hf-row${variant ? ` hf-row--${variant}` : ''}`} aria-label={title}>
      <div className="hf-row__head">
        <h2 className="hf-row__title">{title}</h2>
        <div className="hf-row__actions">
          {seeAllTo && (
            <Link to={seeAllTo} className="hf-row__all" aria-label={`Näytä kaikki: ${title}`}>
              <span className="hf-row__all-text">Näytä kaikki</span>
              <span className="hf-row__all-icon" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2.2} />
              </span>
            </Link>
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

  const eta = formatEta(minutes)
  const badge = offerBadge(restaurant)
  const percent = badge ? String(badge.value).replace(/[^0-9]/g, '') : ''
  // Kortti käyttäjän mallikuvan mukaan (23.12.2026): nimi, toimitusmaksu,
  // arvio · aika.
  const fee = freeDelivery ? '0 €' : `alk. ${formatPrice(DELIVERY_BID.minCents)}`
  const metaLabel = [
    eta && `Toimitusaika ${eta}`,
    freeDelivery ? 'toimitusmaksu 0 €' : `toimitusmaksu alkaen ${formatPrice(DELIVERY_BID.minCents)}`,
  ]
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
        <span aria-hidden="true">Toimitusmaksu {fee}</span>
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
            </>
          )}
          {eta && <span className="hf-card__eta">{rating != null ? ' · ' : ''}{eta}</span>}
        </p>
      )}
    </Wrapper>
  )
}

function FeedBanners({ items, placement }) {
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
            to={item.href ?? `/haku?q=${encodeURIComponent(item.title)}`}
            className="hf-banner"
          >
            <img src={item.image} alt={item.alt ?? ''} loading="lazy" decoding="async" />
            <span className="hf-banner__shade" aria-hidden="true" />
            <span className="hf-banner__text">
              <span className="hf-banner__label">Ravintola</span>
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

function AllRestaurants({ restaurants, favoriteIds, onToggleFavorite }) {
  const [sortId, setSortId] = useState(ALL_SORTS[0].id)
  const [shown, setShown] = useState(ALL_PAGE)
  const sorted = useMemo(() => {
    const sort = ALL_SORTS.find((s) => s.id === sortId) ?? ALL_SORTS[0]
    return [...restaurants].sort(
      (a, b) => Number(a.is_open === false) - Number(b.is_open === false) || sort.compare(a, b),
    )
  }, [restaurants, sortId])

  if (restaurants.length === 0) return null

  return (
    <section className="hf-all" aria-labelledby="hf-all-title">
      <div className="hf-row__head">
        <h2 className="hf-row__title" id="hf-all-title">
          Kaikki ravintolat
        </h2>
        <span className="hf-all__count">
          {restaurants.length} {restaurants.length === 1 ? 'ravintola' : 'ravintolaa'}
        </span>
      </div>
      <div className="hf-all__sorts" role="group" aria-label="Lajittele ravintolat">
        {ALL_SORTS.map((sort) => (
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
  allRestaurants = [],
}) {
  const visibleGroups = groups.filter((group) => group.items.length > 0)
  const bannerItems = showBanners ? banners : []

  return (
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
      <FeedBanners items={bannerItems} placement={bannersFirst ? 'first' : 'top'} />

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
            {groupIndex === 0 && !bannersFirst && <FeedBanners items={bannerItems} placement="inline" />}
          </div>
        ))}

      {status === 'ready' && (
        <AllRestaurants restaurants={allRestaurants} favoriteIds={favoriteIds} onToggleFavorite={onToggleFavorite} />
      )}
    </div>
  )
}

export default HomeFeed
