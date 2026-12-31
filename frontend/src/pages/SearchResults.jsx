import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal } from 'lucide-react'
import { useDeliveryOnDesktop, useOrderMode } from '../lib/orderMode.js'
import CategoryPills from '../components/CategoryPills.jsx'
import MainHeader from '../components/MainHeader.jsx'
import BackToTop from '../components/BackToTop.jsx'
import Footer from '../components/Footer.jsx'
import { FeedCard, PickupContext } from '../components/HomeFeed.jsx'
import { restaurantDistanceKm as distanceKm } from '../lib/distance.js'
import { SERVICE_AREA } from '../lib/deliveryAddress.js'
import Skeleton from '../components/Skeleton.jsx'
import { allFillerRestaurants, isDealsQuery, searchFillerRestaurants } from '../lib/categories.js'
import { getRestaurants } from '../lib/api.js'
import { QUICK_FILTERS, quickFilterForQuery } from '../lib/quickFilters.js'
import { restaurantDistanceKm, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { SORT_COMPARATORS, rankRestaurants, useRankingSignals } from '../lib/ranking.js'
import { withMcdonaldsImage } from '../lib/mcdonaldsImage.js'
import { supabase } from '../lib/supabaseClient.js'
import { browseFromParams, browseToParams, hasBrowseFilters, matchesBrowse } from '../lib/browseFilters.js'
import BrowseSheet from '../components/BrowseSheet.jsx'
import { CATEGORY_NAMES } from '../lib/categories.js'
import { offerBadge } from '../lib/offers.js'
import './SearchResults.css'

// Lajitteluvaihtoehdot: työpöydän valikko ja mobiilin suodatinpaneeli.
// "Lähin ensin" vain kun toimitusosoite on annettu.
const SORT_OPTIONS = [
  { value: 'relevance', label: 'Suositellut' },
  { value: 'rating', label: 'Paras arvio' },
  { value: 'eta', label: 'Nopein toimitus' },
  { value: 'distance', label: 'Lähin ensin', needsAddress: true },
]

// Listasivun (esim. Burgerit) ja hakutulosten suodatinnapit kuten sovelluksessa (17.12.2026):
// otsikon alla ravintoloiden määrä ja pienet harmaat napit.
// 22.12.2026: lisätty 7 suodatinta (nopea, auki nyt, kasvis, halvin toimitus,
// nouto, uudet, edullinen) ja uusi ulkoasu: pienet ikonit + alleviivaus.
// 23.12.2026: kasvis ja edullinen poistettu (käyttäjä).
const NEW_DAYS = 90
function idHash(r) {
  let h = 0
  for (const c of String(r.id ?? r.name ?? '')) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}
function isNewRestaurant(r) {
  if (r.created_at) return Date.now() - new Date(r.created_at).getTime() < NEW_DAYS * 86400000
  return idHash(r) % 6 === 0
}
// Kuvakkeet yhtenäisinä ja asiallisina (käyttäjä 23.12.2026). Nouto ei ole enää
// suodatin: se valitaan Toimitus/Nouto-valinnasta (headerissa ja osoiterivillä).
// deliveryOnly: piilossa noudossa.
const LIST_FILTERS = [
  { key: 'all', label: 'Kaikki' },
  { key: 'deals', label: 'Tarjoukset', test: (r) => Boolean(offerBadge(r)) },
  { key: 'open', label: 'Auki nyt', test: (r) => r.is_open !== false },
  { key: 'free', label: 'Ilmainen kuljetus', test: (r) => Boolean(r.free_delivery), deliveryOnly: true },
  { key: 'near', label: 'Lähelläni', needsAddress: true },
  { key: 'top', label: 'Paras arvio' },
  { key: 'new', label: 'Uudet', test: isNewRestaurant },
]

const RESULT_LIMIT = 20
// Ravintoloissa näytetään kaikki joihin haku liittyy mitenkään (nimi, kategoria tai
// jokin tuote, ks. migraatio 0041) - 20:n raja katkaisisi osan niistä pois.
const RESTAURANT_RESULT_LIMIT = 100

function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  // Etusivun pikavalinta ("Alle 30 min" ym.): kaikki ehdon täyttävät ravintolat.
  const quickFilter = quickFilterForQuery(query)
  // Etusivun rivin "Näytä kaikki" (?rivi=otsikko): listasivu rivin otsikolla,
  // ei hakua - hakukenttä tyhjänä ja piilossa (käyttäjän pyyntö 10.12.2026).
  const rowTitle = searchParams.get('rivi')
  const headingRef = useRef(null)

  // Kategoriarivistä vaihdettu lista alkaa alusta (sivu on sama, joten selain
  // jättäisi sen keskelle). Ensimmäisellä kerralla paikkaan ei kosketa.
  const shownRow = useRef(rowTitle)
  useEffect(() => {
    if (shownRow.current === rowTitle) return
    shownRow.current = rowTitle
    window.scrollTo(0, 0)
  }, [rowTitle])
  const [listFilter, setListFilter] = useState('all')
  // Etusivun suodatinsivun valinnat (BrowseSheet, 7.11.2026) URL-parametreista.
  const browse = useMemo(() => browseFromParams(searchParams), [searchParams])
  const browseActive = hasBrowseFilters(browse)
  const [inputValue, setInputValue] = useState(rowTitle ? '' : query)
  const [restaurants, setRestaurants] = useState([])
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('idle')
  const [restaurantSort, setRestaurantSort] = useState('relevance')
  // ?suodata=1: etusivun hakupalkin suodatinpainike avaa lajittelun heti (4.11.2026).
  const [sortSheetOpen, setSortSheetOpen] = useState(() => searchParams.get('suodata') === '1')
  // Suodattimet paneelista (Alle 30 min, Ilmainen kuljetus, Arvio 9+), useampi
  // kerrallaan - siirretty etusivun pillereistä 29.10.2026.
  const [activeFilters, setActiveFilters] = useState([])
  // Mobiilin yläpalkki madaltuu heti kun sivua vieritetään.
  const [topbarCompact, setTopbarCompact] = useState(() => window.scrollY > 8)

  useEffect(() => {
    function handleScroll() {
      setTopbarCompact(window.scrollY > 8)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  const navigate = useNavigate()
  const deliveryAddress = useDeliveryAddress()
  // Toimitus/Nouto (käyttäjä 23.12.2026): noudossa kortit näyttävät etäisyyden ja
  // valmistumisajan, lähin ensin, eikä ilmaista kuljetusta.
  const [orderMode] = useOrderMode()
  useDeliveryOnDesktop()
  const pickup = orderMode === 'pickup'
  const pickupOrigin = deliveryAddress
    ? { lat: deliveryAddress.lat, lng: deliveryAddress.lng }
    : { lat: SERVICE_AREA.lat, lng: SERVICE_AREA.lng }
  const { popularity } = useRankingSignals()
  // Järjestykseen tarvittavat kentät, joita hakufunktiot eivät palauta
  // (sponsorointi, ikä, aukioloajat, sijainti) - id -> rivi.
  const [rankingDetails, setRankingDetails] = useState(() => new Map())

  useEffect(() => {
    setInputValue(rowTitle ? '' : query)
  }, [query, rowTitle])

  useEffect(() => {
    if (!inputValue.trim() || (!rowTitle && inputValue.trim() === query.trim())) return undefined
    const timer = setTimeout(() => {
      setSearchParams({ q: inputValue.trim() }, { replace: true })
    }, 400)
    return () => clearTimeout(timer)
  }, [inputValue, setSearchParams])

  useEffect(() => {
    if (!query.trim()) {
      setRestaurants([])
      setItems([])
      setStatus('ready')
      return undefined
    }
    let cancelled = false
    setStatus('loading')
    // "Lähelläsi" järjestää lähimmästä alkaen, muut haut suositellut ensin.
    setRestaurantSort(searchParams.get('jarj') ?? quickFilterForQuery(query)?.sort ?? 'relevance')

    // Pikavalinta ei ole tekstihaku: kaikki ravintolat, joista ehto suodattaa.
    const filter = quickFilterForQuery(query)
    if (filter) {
      getRestaurants()
        .catch(() => [])
        .then((all) => {
          if (cancelled) return
          setRestaurants((all ?? []).filter(filter.test))
          setItems([])
          setStatus('ready')
        })
      return () => {
        cancelled = true
      }
    }

    Promise.all([
      supabase.rpc('search_restaurants', { search_term: query, result_limit: RESTAURANT_RESULT_LIMIT }),
      supabase.rpc('search_menu_items', { search_term: query, result_limit: RESULT_LIMIT }),
    ]).then(([restaurantsRes, itemsRes]) => {
      if (cancelled) return
      setRestaurants(restaurantsRes.data ?? [])
      setItems(itemsRes.data ?? [])
      setStatus('ready')
    })

    return () => {
      cancelled = true
    }
  }, [query])

  useEffect(() => {
    const ids = [...new Set([...restaurants.map((r) => r.id), ...items.map((item) => item.restaurant_id)].filter(Boolean))]
    if (ids.length === 0 || !supabase) return undefined
    let cancelled = false
    supabase
      .from('restaurants')
      .select('id, plan, featured_until, created_at, opening_hours, lat, lng, review_count')
      .in('id', ids)
      .then(({ data }) => {
        if (!cancelled && data) setRankingDetails(new Map(data.map((row) => [row.id, row])))
      })
    return () => {
      cancelled = true
    }
  }, [restaurants, items])

  // Sivu näyttää vain ravintoloita (samat kuin hakunäkymässä, ks. SearchSuggest):
  // annoshaku kertoo vain mitkä ravintolat myyvät haettua ruokaa, ja perään tulevat
  // hakuun liittyvät täyteravintolat.
  const allRestaurants = useMemo(() => {
    const seen = new Set(restaurants.map((r) => r.id))
    const fromItems = []
    for (const item of items) {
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
    const real = [...restaurants, ...fromItems].map((r) => withMcdonaldsImage({ ...rankingDetails.get(r.id), ...r }))
    const realNames = new Set(real.map((r) => r.name?.toLowerCase()))
    // Tarjoukset-laatikko (kategoriarivi) ja etusivun tarjousrivi hakevat sanalla
    // "Tarjoukset": tuloksissa kaikki, joiden kortissa on tarjousmerkki.
    const fillers = (
      quickFilter
        ? allFillerRestaurants().filter(quickFilter.test)
        : isDealsQuery(query)
          ? allFillerRestaurants().filter((r) => offerBadge(r))
          : searchFillerRestaurants(query)
    ).filter((f) => !realNames.has(f.name.toLowerCase()))
    return [...real, ...fillers].map((r) => ({ ...r, distance_km: restaurantDistanceKm(r, deliveryAddress) }))
  }, [restaurants, items, query, quickFilter, deliveryAddress, rankingDetails])

  // Haku päättää mitkä ravintolat näytetään, järjestys tulee delivon säännöstä
  // (lib/ranking.js): "Suositellut" = sponsorit paikoille 1 ja 4 ja muut pisteiden
  // mukaan, asiakkaan oma valinta tarkasti valinnan mukaan (enintään 1 sponsori).
  const sortedRestaurants = useMemo(() => {
    const tests = QUICK_FILTERS.filter((filter) => activeFilters.includes(filter.id)).map((filter) => filter.test)
    return rankRestaurants(
      allRestaurants.filter((r) => tests.every((test) => test(r)) && matchesBrowse(r, browse)),
      {
        address: deliveryAddress,
        popularity,
        compare: SORT_COMPARATORS[restaurantSort] ?? null,
      },
    )
  }, [allRestaurants, activeFilters, restaurantSort, deliveryAddress, popularity, browse])

  // Listasivun suodatinnappi rajaa ja järjestää näytettävät ravintolat.
  const shownRestaurants = useMemo(() => {
    const f = LIST_FILTERS.find((x) => x.key === listFilter && !(pickup && x.deliveryOnly))
    let list = f?.test ? sortedRestaurants.filter(f.test) : sortedRestaurants
    if (pickup && (!f || f.key === 'all')) {
      list = [...list].sort((a, b) => (distanceKm(a, pickupOrigin) ?? 99) - (distanceKm(b, pickupOrigin) ?? 99))
    }
    if (f?.key === 'top') list = [...list].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    if (f?.key === 'near') list = [...list].sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity))
    return list
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedRestaurants, listFilter, pickup, deliveryAddress])

  // Noudossa piilotettu välilehti (Ilmainen kuljetus) ei jää valituksi.
  const activeListFilter = LIST_FILTERS.some((f) => f.key === listFilter && !(pickup && f.deliveryOnly)) ? listFilter : 'all'

  return (
    <div className="page page--search">
      {/* Työpöydällä normaali delivo-header (logo, haku, tili, kori) - sama kuin
          etusivulla. Mobiilissa kevyt search-topbar riittää; kumpikin renderöityy
          aina, CSS näyttää oikean leveyden mukaan (sama tapa kuin Home.jsx:n
          home-mobile-top / restaurant-grid--desktop). */}
      <MainHeader
        alwaysHome
        flatUntilScroll
        search={{
          value: inputValue,
          onChange: setInputValue,
          placeholder: 'Hae ravintoloita...',
        }}
      />

      {!rowTitle && (
      <div className={`search-topbar${topbarCompact ? ' search-topbar--compact' : ''}`}>
        <button type="button" className="search-topbar__back" aria-label="Takaisin" onClick={() => navigate('/ravintolat')}>
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M12 5 7 10l5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="search-topbar__field">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2.2" />
            <path d="m17.5 17.5-4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            aria-label="Hae Bidropista"
            placeholder="Hae Bidropista"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
          {inputValue && (
            <button type="button" aria-label="Tyhjennä haku" onClick={() => setInputValue('')}>
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
      )}

      <CategoryPills watchRef={headingRef} active={rowTitle} />

      <main className={`search-results${rowTitle ? ' search-results--row' : ''}`}>
        <div className="search-results__heading-row" ref={headingRef}>
          {/* Kiinteä otsikko kuten Woltissa - haettu sana näkyy jo hakukentässä
              (työpöydällä headerissa, mobiilissa yläpalkissa). Mobiilissa oikealla
              suodatinpainike, joka avaa lajittelun (käyttäjän kuva 28.10.2026);
              oranssi piste kertoo, että muu kuin oletuslajittelu on valittu. */}
          <div className="search-results__title-row">
            <h1 className="search-results__heading">{rowTitle || (quickFilter?.id === 'all' ? (browseActive ? 'Suodatetut ravintolat' : 'Kaikki ravintolat') : 'Hakutulokset')}</h1>
            {/* Ei suodatusta haussa eikä listasivuilla (käyttäjä 11.12. ja 29.12.2026).
                Vain etusivun suodattimilla rajattu lista saa napin, jotta rajausta voi muuttaa. */}
            {status === 'ready' && !rowTitle && browseActive && (
              <button
                type="button"
                className={`search-filter-btn${restaurantSort !== 'relevance' || activeFilters.length > 0 || browseActive ? ' is-active' : ''}`}
                aria-label="Suodata ja lajittele hakutulokset"
                aria-haspopup="dialog"
                onClick={() => setSortSheetOpen(true)}
              >
                {/* Sama ikoni kuin etusivun hakupalkissa (7.11.2026). */}
                <SlidersHorizontal size={20} strokeWidth={1.9} aria-hidden="true" />
              </button>
            )}
          </div>
          {query && !rowTitle && quickFilter?.id !== 'all' && <p className="search-results__heading-sub">haulle &quot;{query}&quot;</p>}
          {status === 'ready' && query.trim() && allRestaurants.length > 0 && (
            <>
              <p className="list-count">
                {shownRestaurants.length} {shownRestaurants.length === 1 ? 'ravintola' : 'ravintolaa'}
              </p>
              {(rowTitle || quickFilter) && <div className="list-filters" role="group" aria-label="Suodata ravintoloita">
                {LIST_FILTERS.filter((f) => (!f.needsAddress || deliveryAddress) && !(pickup && f.deliveryOnly)).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`list-filter${activeListFilter === f.key ? ' is-active' : ''}`}
                    aria-pressed={activeListFilter === f.key}
                    onClick={() => setListFilter(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>}
            </>
          )}
        </div>

        {/* Sama suodatinsivu kuin etusivun hakupalkin napista (käyttäjän pyyntö
            7.11.2026): valinnat tulevat nykyisen haun päälle. */}
        {sortSheetOpen && (
          <BrowseSheet
            restaurants={allRestaurants}
            categories={CATEGORY_NAMES.filter((name) => allRestaurants.some((r) => r.category === name))}
            hasAddress={Boolean(deliveryAddress)}
            initial={{ ...browse, sort: restaurantSort }}
            onClose={() => setSortSheetOpen(false)}
            onApply={(filters) => {
              setActiveFilters([])
              setRestaurantSort(filters.sort)
              navigate(`/haku?${browseToParams(filters, query || 'Kaikki ravintolat')}`, { replace: true })
            }}
          />
        )}

        {status === 'loading' && <Skeleton variant="grid" label="Haetaan" />}

        {status === 'ready' && !query.trim() && <p className="state-message">Kirjoita jotain hakeaksesi.</p>}

        {status === 'ready' && query.trim() && allRestaurants.length === 0 && (
          <div className="search-none">
            <h2>Ei tuloksia</h2>
            <p>Tarkista kirjoitusasu tai kokeile toista sanaa.</p>
          </div>
        )}

        {status === 'ready' && allRestaurants.length > 0 && (
          <section className="search-results__section">
            <div className="search-results__section-header">
              {!rowTitle && <h2>Ravintolat ja kaupat</h2>}

              {/* Lajittelu vaikuttaa oikeasti järjestykseen - "Paras arvio" ja
                  "Nopein toimitus" lukevat samoja kenttiä joita kortti jo näyttää,
                  ei mitään uutta tai keksittyä. Yhden osuman kanssa lajittelu ei
                  tee mitään, joten kontrollia ei silloin näytetä. */}
              {/* Listasivulla napit hoitavat järjestyksen, ei erillistä valikkoa (17.12.2026). */}
              {allRestaurants.length > 1 && !rowTitle && (
                <div className="search-sort">
                  <label htmlFor="restaurant-sort" className="search-sort__label">
                    Lajittelu
                  </label>
                  <div className="search-sort__control">
                    <select
                      id="restaurant-sort"
                      value={restaurantSort}
                      onChange={(e) => setRestaurantSort(e.target.value)}
                    >
                      {SORT_OPTIONS.filter((option) => !option.needsAddress || deliveryAddress).map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <svg className="search-sort__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path
                        d="m6 8 4 4 4-4"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Samat kortit kuin etusivulla (käyttäjä 23.12.2026). */}
            <PickupContext.Provider value={{ pickup, origin: pickupOrigin }}>
              <div className="hf search-results__feed">
                <div className="hf-all__grid">
                  {shownRestaurants.map((r) => (
                    <FeedCard key={r.id} restaurant={r} />
                  ))}
                </div>
              </div>
            </PickupContext.Provider>
          </section>
        )}
      </main>

      <BackToTop />
      <Footer />
    </div>
  )
}

export default SearchResults
