import { headerName } from '../lib/format.js'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Clock, X } from 'lucide-react'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { formatEta } from '../lib/delivery.js'
import { reviewCountFor } from '../lib/demoReviews.js'
import { formatStars } from '../lib/score.js'
import { loadRecentSearches, saveRecentSearches } from '../lib/recentSearches.js'
import './SearchStart.css'

// Haun aloitusnäkymä puhelimella (käyttäjän pyyntö 10.11.2026: kokonaan uusi,
// oma design). Ylhäältä alas: viimeisimmät haut, Kuopion top 5 numeroituna
// listana, mieliteot tekstilaattoina ja linkki kaikkiin ravintoloihin.
export default function SearchStart({ restaurants, categories, onNavigate }) {
  const [recent, setRecent] = useState(loadRecentSearches)

  const top = [...restaurants]
    .filter((r) => !r.isPlaceholder || r.image_url)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 5)

  // Ensimmäinen kuvallinen ravintola kustakin ruokalajista ("Kebab & Pizza" osuu myös Kebab- ja Pizza-ravintoloihin).
  function categoryImage(category) {
    const words = category.toLowerCase().split(/\s*&\s*/)
    const hit = restaurants.find(
      (r) => r.image_url && r.category && words.some((w) => r.category.toLowerCase().includes(w)),
    )
    return hit?.image_url ?? null
  }

  function removeRecent(term) {
    const next = recent.filter((item) => item !== term)
    setRecent(next)
    saveRecentSearches(next)
  }

  return (
    <div className="search-start">
      {/* Uusi ilme (käyttäjän pyyntö 6.12.2026, top 5 ennallaan): viimeisimmät
          haut pieninä harmaina sanoina vierekkäin, ruokalajit tekstilistana
          ilman laattoja ja lopussa hillitty linkki kaikkiin ravintoloihin. */}
      {recent.length > 0 && (
        <section className="search-start__section">
          <div className="search-start__head">
            <h3>Viimeisimmät</h3>
            <button
              type="button"
              className="search-start__clear"
              onClick={() => {
                setRecent([])
                saveRecentSearches([])
              }}
            >
              Tyhjennä
            </button>
          </div>
          <ul className="search-start__chips">
            {recent.map((term) => (
              <li key={term}>
                <Link to={`/haku?q=${encodeURIComponent(term)}`} onClick={onNavigate}>
                  <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
                  {term}
                </Link>
                <button type="button" aria-label={`Poista haku ${term}`} onClick={() => removeRecent(term)}>
                  <X size={13} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {top.length > 0 && (
        <section className="search-start__section">
          <div className="search-start__head">
            <h3>Kuopion kärjessä tänään</h3>
          </div>
          <ol className="search-start__top">
            {top.map((r, index) => (
              <li key={r.id}>
                <Link to={r.isPlaceholder ? `/haku?q=${encodeURIComponent(r.name)}` : `/ravintola/${r.id}`} onClick={onNavigate}>
                  <span className="search-start__rank" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="search-start__thumb">
                    {r.image_url ? (
                      <img src={r.image_url} alt="" loading="lazy" />
                    ) : (
                      <RestaurantAvatarPlaceholder name={r.name} size="thumb" />
                    )}
                  </span>
                  <span className="search-start__info">
                    <strong>{headerName(r.name)}</strong>
                    <span>
                      {[
                        // Sama muoto kuin ravintolakorteissa (9.12.2026).
                        r.category,
                        r.rating != null ? `${formatStars(r.rating)} ★ (${reviewCountFor(r)})` : null,
                        formatEta(r.pickup_estimate_minutes),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <ChevronRight className="search-start__chevron" size={18} strokeWidth={2} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {categories.length > 0 && (
        <section className="search-start__section">
          <div className="search-start__head">
            <h3>Ruokalajit</h3>
          </div>
          <ul className="search-start__cats search-start__cats--tiles">
            {/* Ei päällekkäisiä ruokalajeja: "Kebab" pois, kun "Kebab & Pizza" on listalla (9.12.2026). */}
            {categories
              .filter((c) => !categories.some((o) => o !== c && o.toLowerCase().startsWith(`${c.toLowerCase()} `)))
              // Vain ruokalajit, joille löytyy ravintolan kuva.
              .filter((c) => categoryImage(c))
              .map((category) => (
              <li key={category}>
                <Link to={`/haku?q=${encodeURIComponent(category)}`} onClick={onNavigate}>
                  {/* Laatikko: nimi vasemmalla, ravintolan kuva oikealla (9.12.2026). */}
                  <span className="search-start__cat-name">{category}</span>
                  <span className="search-start__cat-img" aria-hidden="true">
                    <img src={categoryImage(category)} alt="" loading="lazy" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </div>
  )
}
