import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'
import SearchSuggest from './SearchSuggest.jsx'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { rememberSearch } from '../lib/recentSearches.js'
import './PhoneSearch.css'

// Puhelimen koko ruudun haku (29.12.2026). Tyhjänä käyttäjän
// alkuperäinen ruokalajilista. Kirjoittaessa Woltin mallilla ravintolakortit ja
// tuoterivit (SearchSuggest, variant="phone"). Tietokoneella on oma hakuikkunansa
// (SearchDialog).
export default function PhoneSearch({ onClose, onBack = onClose }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const scrollRef = useRef(null)
  const [query, setQuery] = useState('')
  const term = query.trim()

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
          <button type="button" className="psearch__back" aria-label="Sulje haku" onClick={onBack}>
            <ArrowLeft size={24} strokeWidth={2} aria-hidden="true" />
          </button>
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
      </form>

      {term ? (
        <SearchSuggest query={term} variant="phone" onNavigate={openResult} />
      ) : (
        <div className="psearch__start">
          <h2>Mitä tekis mieli?</h2>
          <ul>
            {FLAT_CATEGORY_TILES.map((tile) => (
              <li key={tile.label}>
                <Link to={tile.href} onClick={onClose}>
                  <img src={tile.icon3d} alt="" />
                  {tile.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
