import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCart } from '../lib/CartContext.jsx'
import DealPrice from './DealPrice.jsx'
import { dealPriceCents } from '../lib/dailyDeals.js'
import { areAllGroupsValid, buildSelectedOptionsPayload, getDefaultSelection, getOptionGroups } from '../lib/menuOptions.js'
import { FeedCard } from './HomeFeed.jsx'
import { getRestaurants } from '../lib/api.js'
import { formatEta } from '../lib/delivery.js'
import { CHEAPEST_COURIER_CENTS } from '../lib/demoCouriers.js'
import { formatPrice } from '../lib/format.js'
import { useOrderMode } from '../lib/orderMode.js'
import { formatStars } from '../lib/score.js'
import { allFillerRestaurants } from '../lib/categories.js'
import { searchRestaurants } from '../lib/searchEngine.js'
import { withMcdonaldsImage } from '../lib/mcdonaldsImage.js'
import { supabase } from '../lib/supabaseClient.js'
import './SearchSuggest.css'

const FIRST_ROW_COUNT = 4
const PHONE_ITEMS = 5

// Hakuehdotukset: ravintolat ja niiden alla kuvalliset tuotteet (6.12.2026). Sama toteutus
// sekä headerin hakunäkymässä että mobiilin koko ruudun haussa, jotta
// hakulogiikka on vain yhdessä paikassa.
//
// Haku sietää pieniä kirjoitusvirheitä ("pizzta" -> "pizza") trigram-
// samankaltaisuuden avulla (search_restaurants/search_menu_items, ks.
// migraatio 0027) - pelkkä ilike vaatisi tarkan osajonon.

// Ravintolat samoilla korteilla kuin etusivulla, puhelimen neliökoossa
// (käyttäjä 24.12.2026). Kortin linkistä haku sulkeutuu (onNavigate).
function RestaurantCards({ restaurants, onNavigate, grid = false, large = false }) {
  const cards = restaurants.map((r) => <FeedCard key={r.id} restaurant={r} />)
  return (
    <div
      className={`hf ${large ? 'search-suggest-large' : 'search-suggest-cards'}`}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        if (e.target.closest('a')) onNavigate?.()
      }}
    >
      {large ? cards : grid ? <div className="search-suggest-restaurants--grid">{cards}</div> : <HRow count={cards.length}>{cards}</HRow>}
    </div>
  )
}

// Tuotekortti hakutuloksissa (käyttäjän pyyntö 6.12.2026): vain kuvalliset
// tuotteet, + lisää suoraan ostoskoriin. Jos tuotteella on pakollisia
// valintoja, joita oletukset eivät täytä, avataan ravintolan sivu.
function useQuickAdd(item, onNavigate) {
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
      // Sama tarjoushinta kuin ravintolan sivulla; backend veloittaa sen.
      unitPriceCents: dealPriceCents(full) + delta,
    })
    setState('added')
    setTimeout(() => setState('idle'), 1400)
  }

  return { state, add }
}

function AddButton({ item, onNavigate }) {
  const { state, add } = useQuickAdd(item, onNavigate)
  return (
    <button
      type="button"
      className={`search-suggest-item__add${state === 'added' ? ' is-added' : ''}`}
      aria-label={`Lisää ${item.name} ostoskoriin`}
      onClick={add}
    >
      {state === 'added' ? <Check size={15} strokeWidth={2.6} /> : <Plus size={16} strokeWidth={2.4} />}
    </button>
  )
}

// Tuote rivinä puhelimen haussa (käyttäjän kuva Woltista 29.12.2026): kuva
// vasemmalla, oikealla hinta, nimi, ravintola ja toimituksen tiedot.
function ItemResultRow({ item, restaurant, pickup, onNavigate }) {
  const free = restaurant?.free_delivery ?? item.restaurant_free_delivery
  const rating = restaurant?.rating ?? item.restaurant_rating
  const details = [
    pickup ? 'Nouto' : free ? 'Ilmainen toimitus' : `alk. ${formatPrice(CHEAPEST_COURIER_CENTS)}`,
    formatEta(restaurant?.pickup_estimate_minutes ?? item.restaurant_pickup_estimate_minutes),
  ].filter(Boolean)
  return (
    <Link to={`/ravintola/${item.restaurant_id}`} className="psearch-item" onClick={onNavigate}>
      <span className="psearch-item__media">
        <img src={item.image_url} alt="" loading="lazy" />
        <AddButton item={item} onNavigate={onNavigate} />
      </span>
      <span className="psearch-item__text">
        <DealPrice item={item} className="psearch-item__price" />
        <span className="psearch-item__name">{item.name}</span>
        <span className="psearch-item__shop">{restaurant?.name ?? item.restaurant_name}</span>
        <span className="psearch-item__shop">
          {details.join(' · ')}
          {rating != null && ` · ${formatStars(rating)} ★`}
        </span>
      </span>
    </Link>
  )
}

export function ItemResultCard({ item, onNavigate }) {
  return (
    <Link
      to={`/ravintola/${item.restaurant_id}`}
      className="search-suggest-product"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onNavigate}
    >
      <span className="search-suggest-product__media">
        <img src={item.image_url} alt="" loading="lazy" />
        <AddButton item={item} onNavigate={onNavigate} />
      </span>
      <span className="search-suggest-product__name">{item.name}</span>
      <DealPrice item={item} className="search-suggest-product__price" />
      <span className="search-suggest-product__shop">{item.restaurant_name}</span>
    </Link>
  )
}

// Tuoterivi vierityksellä; tietokoneella nuolinapit reunoilla (käyttäjän
// pyyntö 6.12.2026), näkyvät vain kun siihen suuntaan voi vierittää.
export function HRow({ children, count }) {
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
        if (!cancelled) setRestaurantResults((data ?? []).map(withMcdonaldsImage))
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
    return [...engine, ...fromItems.filter((r) => !engineNames.has(r.name?.toLowerCase())).map(withMcdonaldsImage)]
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

  // Kun haussa on tuotteita (käyttäjä 24.12.2026): neliörivi, tuotelaatikot ja
  // loput ravintolat isoina kortteina. Jos ravintoloita ei jää yli, isoihin
  // tulee muita auki olevia suosittuja, ettei sama ravintola näy kahdesti.
  const hasItems = shownItems.length > 0
  const rowRestaurants = hasItems ? shownRestaurants.slice(0, FIRST_ROW_COUNT) : shownRestaurants
  const largeRestaurants = useMemo(() => {
    if (!hasItems) return []
    const rest = shownRestaurants.slice(FIRST_ROW_COUNT)
    if (rest.length > 0) return rest
    const shown = new Set(shownRestaurants.map((r) => r.name?.toLowerCase()))
    return allRestaurants
      .filter((r) => r.is_open !== false && !shown.has(r.name?.toLowerCase()))
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 4)
  }, [hasItems, shownRestaurants, allRestaurants])

  const [mode] = useOrderMode()
  const [allItems, setAllItems] = useState(false)
  useEffect(() => setAllItems(false), [query])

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

  // Puhelimen haku Woltin mallilla (käyttäjän kuva 29.12.2026): ravintolat
  // vaakarivinä ja tuotteet allekkain. Ilman tuotteita ravintolat isoina.
  if (variant === 'phone' && hasResults) {
    const phoneItems = allItems ? shownItems : shownItems.slice(0, PHONE_ITEMS)
    return (
      <div className="psearch__results">
        <section>
          <div className="psearch__head">
            <h2>Ravintolat ja kaupat</h2>
            <Link to={seeAllHref} onClick={onNavigate}>
              Katso kaikki
            </Link>
          </div>
          <RestaurantCards
            restaurants={hasItems ? shownRestaurants.slice(0, 10) : shownRestaurants}
            onNavigate={onNavigate}
            large={!hasItems}
          />
        </section>
        {hasItems && (
          <section>
            <div className="psearch__head">
              <h2>Hakutulokset</h2>
              {shownItems.length > phoneItems.length && (
                <button type="button" onClick={() => setAllItems(true)}>
                  Katso kaikki
                </button>
              )}
            </div>
            {phoneItems.map((item) => (
              <ItemResultRow
                key={item.id}
                item={item}
                restaurant={allRestaurants.find((r) => r.id === item.restaurant_id)}
                pickup={mode === 'pickup'}
                onNavigate={onNavigate}
              />
            ))}
          </section>
        )}
      </div>
    )
  }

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
          <RestaurantCards restaurants={rowRestaurants} onNavigate={onNavigate} />
        </div>
      )}

      {shownItems.length > 0 && (
        <div className="search-suggest-section">
          <div className="search-suggest-section__header">
            <h3 className="search-suggest-section__title">Tuotteet</h3>
            <Link to={seeAllHref} className="search-suggest-section__all" onClick={onNavigate}>
              Katso kaikki
            </Link>
          </div>
          <HRow count={shownItems.length}>
            {shownItems.map((item) => (
              <ItemResultCard key={item.id} item={item} onNavigate={onNavigate} />
            ))}
          </HRow>
        </div>
      )}

      {largeRestaurants.length > 0 && (
        <div className="search-suggest-section">
          <div className="search-suggest-section__header">
            <h3 className="search-suggest-section__title">Lisää ravintoloita</h3>
          </div>
          <RestaurantCards restaurants={largeRestaurants} onNavigate={onNavigate} large />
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
              <RestaurantCards restaurants={fallback} onNavigate={onNavigate} grid />
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default SearchSuggest
