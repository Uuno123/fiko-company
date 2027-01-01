import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Search, X } from 'lucide-react'
import SearchSuggest from './SearchSuggest.jsx'
import { restaurantLogo } from '../lib/brandLogos.js'
import { SEARCH_CATEGORY_TILES } from '../lib/flatCategories.js'
import { restaurantTitle } from '../lib/format.js'
import { offerBadge } from '../lib/offers.js'
import { rememberSearch } from '../lib/recentSearches.js'
import './PhoneSearch.css'

// Vain ravintolat, joilla on logo (käyttäjä 1.1.2027): ensin suosikit, sitten muut.
function placesWithLogo(restaurants) {
  const byName = new Map()
  for (const r of restaurants) {
    if (r.is_open !== false && !byName.has(r.name) && restaurantLogo(r)) byName.set(r.name, r)
  }
  return [...byName.values()].slice(0, 12)
}

// Ravintolan neliö: logo ja nimi. Punainen % vain oikeissa alennuksissa, kuten korteissa.
function PopularPlace({ restaurant, onNavigate }) {
  const { id, name, isPlaceholder } = restaurant
  const logo = restaurantLogo(restaurant)
  const discount = /\d/.test(String(offerBadge(restaurant)?.value ?? ''))
  return (
    <li>
      <Link to={isPlaceholder ? `/haku?q=${encodeURIComponent(name)}` : `/ravintola/${id}`} onClick={onNavigate}>
        <span
          className={`psearch-place__media${logo.full ? '' : ' is-logo'}`}
          style={logo.bg ? { background: logo.bg } : undefined}
        >
          <img src={logo.src} alt="" />
          {discount && (
            <span className="psearch-place__offer" role="img" aria-label="Tarjous">
              %
            </span>
          )}
        </span>
        <span className="psearch-place__name">{restaurantTitle(name)}</span>
      </Link>
    </li>
  )
}

// Puhelimen koko ruudun haku. Tyhjänä käyttäjän mallikuvan mukaan (1.1.2027): suositut
// paikat rivinä ja ruokalajit kuvallisina laattoina. Kirjoittaessa tulokset
// ravintoloittain (SearchSuggest, variant="phone"). Tietokoneella on oma
// hakuikkunansa (SearchDialog). popular: etusivun Suosikit-rivi { items, seeAllTo },
// restaurants: muut ravintolat, joilla rivi täydennetään. initialQuery: hakutulossivun haku.
export default function PhoneSearch({ popular, restaurants = [], initialQuery = '', onClose, onBack = onClose }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const scrollRef = useRef(null)
  const [query, setQuery] = useState(initialQuery)
  const term = query.trim()
  const places = placesWithLogo([...(popular?.items ?? []), ...restaurants])

  // Sivu haun alla ei vieri.
  useEffect(() => {
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0)
  }, [term])

  function submit(event) {
    event.preventDefault()
    if (!term) return
    rememberSearch(term)
    onClose()
    navigate(`/haku?q=${encodeURIComponent(term)}`)
  }

  function openResult() {
    rememberSearch(term)
    onClose()
  }

  return (
    <div className="psearch" role="dialog" aria-modal="true" aria-label="Haku" ref={scrollRef}>
      <form className="psearch__bar" role="search" onSubmit={submit}>
        <div className="psearch__field">
          <Search size={20} strokeWidth={2.2} aria-hidden="true" />
          {/* Näppäimistö ei hyppää esiin itsestään (käyttäjä 6.12.2026). */}
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Hae Bidropista"
            placeholder="Hae Bidropista..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="psearch__clear"
              aria-label="Tyhjennä haku"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
            >
              <span>
                <X size={13} strokeWidth={3} aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
        <button type="button" className="psearch__cancel" onClick={onBack}>
          Peruuta
        </button>
      </form>

      {term ? (
        <SearchSuggest query={term} variant="phone" onNavigate={openResult} />
      ) : (
        <div className="psearch__start">
          {places.length > 0 && (
            <section>
              <div className="psearch__head">
                <h2>Suositut paikat</h2>
                {popular?.seeAllTo && (
                  <Link to={popular.seeAllTo} aria-label="Kaikki suositut paikat" onClick={onClose}>
                    Kaikki
                    <ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" />
                  </Link>
                )}
              </div>
              <ul className="psearch__places">
                {places.map((restaurant) => (
                  <PopularPlace key={restaurant.id ?? restaurant.name} restaurant={restaurant} onNavigate={onClose} />
                ))}
              </ul>
            </section>
          )}
          <section>
            <div className="psearch__head">
              <h2>Mitä tekis mieli?</h2>
            </div>
            <ul className="psearch__tiles">
              {SEARCH_CATEGORY_TILES.map((tile) => (
                <li key={tile.label}>
                  <Link to={tile.href} onClick={onClose}>
                    {tile.label}
                    <img src={tile.icon} alt="" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}
