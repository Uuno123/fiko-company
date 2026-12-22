import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCart } from '../lib/CartContext.jsx'
import { formatPrice } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { areAllGroupsValid, buildSelectedOptionsPayload, getDefaultSelection, getOptionGroups } from '../lib/menuOptions.js'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { getRestaurants } from '../lib/api.js'
import { allFillerRestaurants } from '../lib/categories.js'
import { searchRestaurants } from '../lib/searchEngine.js'
import { offerBadge } from '../lib/offers.js'
import { DELIVERY_PRICE_FROM, formatEta } from '../lib/delivery.js'
import { reviewCountFor } from '../lib/demoReviews.js'
import { supabase } from '../lib/supabaseClient.js'
import './SearchSuggest.css'

// Hakuehdotukset: ravintolat ja niiden alla kuvalliset tuotteet (6.12.2026). Sama toteutus
// sekä headerin hakunäkymässä että mobiilin koko ruudun haussa, jotta
// hakulogiikka on vain yhdessä paikassa.
//
// Haku sietää pieniä kirjoitusvirheitä ("pizzta" -> "pizza") trigram-
// samankaltaisuuden avulla (search_restaurants/search_menu_items, ks.
// migraatio 0027) - pelkkä ilike vaatisi tarkan osajonon.
// placeholderHref: täyteravintolan kortti linkkinä (esim. hakuun), muuten ei-linkki.
export function RestaurantResultCard({ restaurant: r, onNavigate, placeholderHref }) {
  // Sama tarjousmerkki kuin etusivun korteissa (käyttäjän pyyntö 8.12.2026).
  const badge = r.isPlaceholder && !placeholderHref ? null : offerBadge(r)
  // Täyteravintolalla ei ole omaa sivua - kortti näkyy mutta ei ole linkki,
  // kuten etusivullakin (RestaurantCard disabled).
  const disabled = r.isPlaceholder && !placeholderHref
  const Wrapper = disabled ? 'div' : Link
  const wrapperProps = disabled
    ? { 'aria-disabled': true }
    : {
        to: r.isPlaceholder ? placeholderHref : `/ravintola/${r.id}`,
        onMouseDown: (e) => e.preventDefault(),
        onClick: onNavigate,
      }

  return (
    <Wrapper
      {...wrapperProps}
      className={`search-suggest-restaurant-card${disabled ? ' search-suggest-restaurant-card--disabled' : ''}`}
    >
      <div className="search-suggest-restaurant-card__media">
        {/* Isossa kortissa ravintolan oma kuva eikä ketjun logo (käyttäjän pyyntö 2.11.2026). */}
        {r.image_url ? (
          <img src={r.image_url} alt={r.name} loading="lazy" />
        ) : (
          <RestaurantAvatarPlaceholder name={r.name} />
        )}
        {/* Sama tarjouslappu kuin etusivun korteissa (22.12.2026). */}
        {badge && (
          <span className="search-suggest-restaurant-card__badge">
            {`${String(badge.value).replace(/[^0-9]/g, '')}% säästöä valituista tuotteista`}
          </span>
        )}
      </div>
      <div className="search-suggest-restaurant-card__body">
        <span className="search-suggest-restaurant-card__name">
          <span className="search-suggest-restaurant-card__name-text">{r.name}</span>
        </span>
        {/* Kategoria pois hakuehdotuksista (käyttäjä 10.12.2026). */}
      </div>
      <DeliveryMeta shop={r} className="search-suggest-restaurant-card__meta" withRating />
    </Wrapper>
  )
}

// Arvostelujen määrä pyöristettynä kuten etusivun korteissa: 493 -> "490+".
function roundedReviewCount(count) {
  const n = Number(count) || 0
  return n < 10 ? String(n) : `${Math.floor(n / 10) * 10}+`
}

// Kuljetusrivi: pyörä, hinta (ilmainen oranssina) ja aika; tuotteilla myös arvio.
function DeliveryMeta({ shop, className, withRating = false }) {
  if (!shop) return null
  // Kaksi riviä kuten etusivun korteissa (10.12.2026): 1. toimitusmaksu kokonaan
  // näkyvissä, 2. arvio (määrä) · aika.
  const hasRating = withRating && shop.rating != null
  const eta = formatEta(shop.pickup_estimate_minutes)
  return (
    <span className={`${className} search-suggest-meta--stack`}>
      <span className="search-suggest-fee">
        {shop.free_delivery ? (<>Toimitusmaksu <span className="fee-free-red">0,00 €</span></>) : `Toimitusmaksu ${DELIVERY_PRICE_FROM}`}
      </span>
      {hasRating || eta ? (
        <span className="search-suggest-meta__second">
          {hasRating && (
            <>
              <b className="search-suggest-meta__score">{formatStars(shop.rating)}</b>
              <span className="search-suggest-meta__star">★</span>
              <span className="search-suggest-meta__count">({roundedReviewCount(reviewCountFor(shop))})</span>
            </>
          )}
          {hasRating && eta ? ' · ' : ''}
          {eta}
        </span>
      ) : null}
    </span>
  )
}

// Tuotekortti hakutuloksissa (käyttäjän pyyntö 6.12.2026): vain kuvalliset
// tuotteet, + lisää suoraan ostoskoriin. Jos tuotteella on pakollisia
// valintoja, joita oletukset eivät täytä, avataan ravintolan sivu.
function ItemResultCard({ item, shop, onNavigate }) {
  const cart = useCart()
  const navigate = useNavigate()
  const [state, setState] = useState('idle')

  async function add(e) {
    e.preventDefault()
    e.stopPropagation()
    if (state !== 'idle') return
    setState('busy')
    const { data } = await supabase
      .from('menu_items')
      .select('*, menu_item_option_groups(*, menu_item_options(*))')
      .eq('id', item.id)
      .maybeSingle()
    const full = data ?? item
    const groups = getOptionGroups(full)
    const selections = Object.fromEntries(groups.map((g) => [g.id, getDefaultSelection(g)]))
    if (groups.length && !areAllGroupsValid(groups, selections)) {
      onNavigate?.()
      navigate(`/ravintola/${item.restaurant_id}`)
      return
    }
    const selectedOptions = groups.length ? buildSelectedOptionsPayload(groups, selections) : []
    const delta = selectedOptions.reduce((sum, o) => sum + (o.priceDeltaCents ?? 0), 0)
    cart.addItem({ id: item.restaurant_id, name: item.restaurant_name }, full, 1, {
      selectedOptions,
      unitPriceCents: full.price_cents + delta,
    })
    setState('added')
    setTimeout(() => setState('idle'), 1400)
  }

  return (
    <Link
      to={`/ravintola/${item.restaurant_id}`}
      className="search-suggest-item"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onNavigate}
    >
      <span className="search-suggest-item__media">
        <img src={item.image_url} alt="" loading="lazy" />
        <button
          type="button"
          className={`search-suggest-item__add${state === 'added' ? ' is-added' : ''}`}
          aria-label={`Lisää ${item.name} ostoskoriin`}
          onClick={add}
        >
          {state === 'added' ? <Check size={15} strokeWidth={2.6} /> : <Plus size={16} strokeWidth={2.4} />}
        </button>
      </span>
      {/* Tiedot kuvan oikealla puolella (mallikuva 8.12.2026). */}
      <span className="search-suggest-item__info">
        <span className="search-suggest-item__price">{formatPrice(item.price_cents)}</span>
        <span className="search-suggest-item__name">{item.name}</span>
        <span className="search-suggest-item__shop">{item.restaurant_name}</span>
        <DeliveryMeta shop={shop} className="search-suggest-item__meta" withRating />
      </span>
    </Link>
  )
}

// Tuoterivi vierityksellä; tietokoneella nuolinapit reunoilla (käyttäjän
// pyyntö 6.12.2026), näkyvät vain kun siihen suuntaan voi vierittää.
function HRow({ children, count }) {
  const rowRef = useRef(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  function update() {
    const el = rowRef.current
    if (!el) return
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }

  useEffect(() => {
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [count])

  function scrollBy(dir) {
    const el = rowRef.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className="search-suggest-items-wrap">
      {edges.left && (
        <button
          type="button"
          className="search-suggest-items__arrow search-suggest-items__arrow--left"
          aria-label="Edelliset"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => scrollBy(-1)}
        >
          <ChevronLeft size={18} strokeWidth={2.4} />
        </button>
      )}
      <div className="search-suggest-hrow" ref={rowRef} onScroll={update}>
        {children}
      </div>
      {edges.right && (
        <button
          type="button"
          className="search-suggest-items__arrow search-suggest-items__arrow--right"
          aria-label="Seuraavat"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => scrollBy(1)}
        >
          <ChevronRight size={18} strokeWidth={2.4} />
        </button>
      )}
    </div>
  )
}

function SearchSuggest({ query, variant = 'dropdown', onNavigate }) {
  const [itemResults, setItemResults] = useState([])
  const [restaurantResults, setRestaurantResults] = useState([])
  const [fallback, setFallback] = useState([])
  // Hakukone käy läpi jokaisen ravintolan (tietokanta + esittelyravintolat)
  // selaimessa, joten "mac" ehdottaa McDonald'sia heti (7.11.2026).
  const [allRestaurants, setAllRestaurants] = useState([])
  useEffect(() => {
    let cancelled = false
    getRestaurants()
      .catch(() => [])
      .then((data) => {
        if (!cancelled) setAllRestaurants(data ?? [])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const term = query?.trim()
    if (!term) {
      setItemResults([])
      setRestaurantResults([])
      return undefined
    }
    let cancelled = false
    const timer = setTimeout(() => {
      supabase.rpc('search_menu_items', { search_term: term }).then(({ data }) => {
        if (!cancelled) setItemResults(data ?? [])
      })
      supabase.rpc('search_restaurants', { search_term: term }).then(({ data }) => {
        if (!cancelled) setRestaurantResults(data ?? [])
      })
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  // Annoksia ei näytetä, mutta annosten haku kertoo mitkä ravintolat myyvät
  // haettua ruokaa (esim. "kinkkupizza" ei osu yhdenkään ravintolan nimeen).
  // Oikeiden ravintoloiden perään tulevat hakuun liittyvät täyteravintolat,
  // jotta näkymä ei jää kahden kortin varaan.
  const shownRestaurants = useMemo(() => {
    const seen = new Set(restaurantResults.map((r) => r.id))
    const fromItems = []
    for (const item of itemResults) {
      if (!item.restaurant_id || seen.has(item.restaurant_id)) continue
      seen.add(item.restaurant_id)
      fromItems.push({
        id: item.restaurant_id,
        name: item.restaurant_name,
        image_url: item.restaurant_image_url,
        is_open: item.restaurant_is_open,
        rating: item.restaurant_rating,
        free_delivery: item.restaurant_free_delivery,
        pickup_estimate_minutes: item.restaurant_pickup_estimate_minutes,
      })
    }
    // Nimiosumat hakukoneella pisteiden mukaan; annoshaun löytämät
    // ravintolat (esim. "kinkkupizza") perään.
    const engine = searchRestaurants([...allRestaurants, ...restaurantResults, ...allFillerRestaurants()], query ?? '')
    const engineNames = new Set(engine.map((r) => r.name?.toLowerCase()))
    return [...engine, ...fromItems.filter((r) => !engineNames.has(r.name?.toLowerCase()))]
  }, [restaurantResults, itemResults, query, allRestaurants])

  // Hakuun osuvien oikeiden ravintoloiden kuvalliset tuotteet: "burger" ei osu
  // tuotenimeen "Big Arch", mutta McDonald's osuu hakuun (6.12.2026).
  const [shopItems, setShopItems] = useState([])
  const realShopIds = useMemo(
    () => shownRestaurants.filter((r) => !r.isPlaceholder && r.id && !String(r.id).startsWith('demo')).slice(0, 6).map((r) => r.id),
    [shownRestaurants],
  )
  const shopKey = realShopIds.join(',')
  useEffect(() => {
    if (!shopKey) {
      setShopItems([])
      return undefined
    }
    let cancelled = false
    supabase
      .from('menu_items')
      .select('id, name, price_cents, image_url, restaurant_id, restaurants(name)')
      .in('restaurant_id', shopKey.split(','))
      .not('image_url', 'is', null)
      .limit(12)
      .then(({ data }) => {
        if (!cancelled)
          setShopItems((data ?? []).map((i) => ({ ...i, restaurant_name: i.restaurants?.name ?? '' })))
      })
    return () => {
      cancelled = true
    }
  }, [shopKey])

  // Vain kuvalliset tuotteet (käyttäjän pyyntö 6.12.2026), enintään 10:
  // ensin nimellä osuvat, sitten osuvien ravintoloiden tuotteet.
  const shownItems = useMemo(() => {
    const seen = new Set()
    return [...itemResults, ...shopItems]
      .filter((i) => i.image_url && i.restaurant_id && !seen.has(i.id) && seen.add(i.id))
      .slice(0, 10)
  }, [itemResults, shopItems])

  // Tuotteen ravintolan kuljetustiedot (hakutulos tai kaikkien ravintoloiden lista).
  const shopById = useMemo(() => {
    const map = new Map()
    for (const r of [...allRestaurants, ...shownRestaurants]) if (r.id) map.set(r.id, r)
    for (const i of itemResults) {
      if (i.restaurant_id && !map.has(i.restaurant_id))
        map.set(i.restaurant_id, {
          free_delivery: i.restaurant_free_delivery,
          pickup_estimate_minutes: i.restaurant_pickup_estimate_minutes,
          rating: i.restaurant_rating,
        })
    }
    return map
  }, [allRestaurants, shownRestaurants, itemResults])

  const hasResults = shownRestaurants.length > 0
  const trimmed = query?.trim() ?? ''

  // Kun haku ei tuota osumia, näytetään silti ravintoloita - mutta omana
  // "suosittua"-osionaan eikä hakutuloksina, koska ne eivät vastaa hakua.
  useEffect(() => {
    if (!trimmed || hasResults || fallback.length > 0) return
    let cancelled = false
    getRestaurants()
      .then((data) => {
        if (cancelled) return
        const open = (data ?? []).filter((r) => r.is_open !== false)
        const pool = open.length > 0 ? open : (data ?? [])
        setFallback([...pool].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 8))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [trimmed, hasResults, fallback.length])

  if (!trimmed) return null

  const seeAllHref = `/haku?q=${encodeURIComponent(trimmed)}`

  return (
    <div className={`search-suggest-panel search-suggest-panel--${variant}`}>
      {shownRestaurants.length > 0 && (
        <div className="search-suggest-section">
          <div className="search-suggest-section__header">
            <h3 className="search-suggest-section__title">Ravintolat ja kaupat</h3>
            <Link to={seeAllHref} className="search-suggest-section__all" onClick={onNavigate}>
              Katso kaikki
            </Link>
          </div>
          <HRow count={shownRestaurants.length}>
            {shownRestaurants.map((r) => (
              <RestaurantResultCard key={r.id} restaurant={r} onNavigate={onNavigate} />
            ))}
          </HRow>
        </div>
      )}

      {shownItems.length > 0 && (
        <div className="search-suggest-section">
          <div className="search-suggest-section__header">
            <h3 className="search-suggest-section__title">Hakutulokset</h3>
            <Link to={seeAllHref} className="search-suggest-section__all" onClick={onNavigate}>
              Katso kaikki
            </Link>
          </div>
          <div className="search-suggest-itemlist">
            {shownItems.map((item) => (
              <ItemResultCard key={item.id} item={item} shop={shopById.get(item.restaurant_id)} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      )}

      {!hasResults && (
        <div className="search-suggest-section">
          <p className="search-suggest-empty">Ei osumia haulla “{trimmed}”.</p>

          {fallback.length > 0 && (
            <>
              <div className="search-suggest-section__header">
                <h3 className="search-suggest-section__title">Suosittuja juuri nyt</h3>
              </div>
              <div className="search-suggest-restaurants search-suggest-restaurants--grid">
                {fallback.map((r) => (
                  <RestaurantResultCard key={r.id} restaurant={r} onNavigate={onNavigate} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default SearchSuggest
