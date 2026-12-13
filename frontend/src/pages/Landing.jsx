import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LocateFixed, MapPin } from 'lucide-react'
import DelivoLogo from '../components/DelivoLogo.jsx'
import Footer from '../components/Footer.jsx'
import MobileMenu from '../components/MobileMenu.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { SEARCH_DEBOUNCE_MS, currentPosition, resolveSuggestion, reverseGeocode, searchAddresses } from '../lib/geocode.js'
import { OUTSIDE_SERVICE_AREA_MESSAGE, isInServiceArea, saveDeliveryAddress } from '../lib/deliveryAddress.js'
import './Landing.css'

// Bidropin yleissivu (13.12.2026): sivu, jolle kaikki tulevat osoitteesta /.
// Punainen koko ruudun yläosa: otsikko ja osoitekenttä keskellä. Osoitteen
// valinta tallentaa toimitusosoitteen ja vie ravintolalistaan (/ravintolat).
export default function Landing() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, status } = useAuth()
  const debounceRef = useRef(null)

  useEffect(() => () => clearTimeout(debounceRef.current), [])

  function handleChange(e) {
    const next = e.target.value
    setQuery(next)
    setError('')
    clearTimeout(debounceRef.current)
    if (next.trim().length < 3) {
      setResults([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const found = await searchAddresses(next)
        setResults(found)
        setOpen(true)
        if (found.length === 0) setError('Osoitetta ei löytynyt. Kirjoita kadun nimi ja numero.')
      } catch {
        setResults([])
        setError('Osoitehaku ei juuri nyt vastaa. Yritä hetken päästä uudelleen.')
      }
    }, SEARCH_DEBOUNCE_MS)
  }

  async function choose(suggestion) {
    setQuery(suggestion.full)
    setOpen(false)
    setBusy(true)
    setError('')
    try {
      const address = await resolveSuggestion(suggestion)
      if (!address) {
        setError('Osoitteen sijaintia ei löytynyt. Kokeile toista osoitetta.')
      } else if (!isInServiceArea(address)) {
        setError(OUTSIDE_SERVICE_AREA_MESSAGE)
      } else {
        saveDeliveryAddress(address)
        navigate('/ravintolat')
        return
      }
    } catch {
      setError('Osoitehaku ei juuri nyt vastaa. Yritä hetken päästä uudelleen.')
    }
    setBusy(false)
  }

  // Nykyinen sijainti (13.12.2026): sama kuin osoite-ikkunassa.
  async function useMyLocation() {
    setOpen(false)
    setError('')
    setBusy(true)
    try {
      const coords = await currentPosition()
      const address = await reverseGeocode(coords.lat, coords.lng)
      if (!address || !isInServiceArea(address)) {
        setError(address ? OUTSIDE_SERVICE_AREA_MESSAGE : 'Sijaintia ei löytynyt. Kirjoita osoite käsin.')
      } else {
        saveDeliveryAddress(address)
        navigate('/ravintolat')
        return
      }
    } catch (err) {
      setError(`${err.message} Voit myös kirjoittaa osoitteen.`)
    }
    setBusy(false)
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (results[0]) choose(results[0])
    else if (query.trim().length < 3) setError('Kirjoita toimitusosoite.')
  }

  // Kirjautunut asiakas ei näe yleissivua, vaan menee suoraan ravintoloihin (13.12.2026).
  if (status === 'loading') return null
  if (isAuthenticated) return <Navigate to="/ravintolat" replace />

  return (
    <div className="landing">
      {/* Valkoinen yläpalkki, jotta logo on musta punaisella pisteellä (13.12.2026). */}
      <div className="landing-topbar">
        <header className="landing-hero__header">
          <div className="landing-hero__brand">
            <button type="button" className="landing-hero__menu" aria-label="Avaa valikko" onClick={() => setMenuOpen(true)}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M23 4H1v3h22V4Zm0 7H1v3h22v-3ZM1 18h22v3H1v-3Z" fill="currentColor" />
              </svg>
            </button>
            <Link to="/" className="landing-hero__logo" aria-label="Bidrop">
              <DelivoLogo />
            </Link>
          </div>
          {/* Kirjaudu / Rekisteröidy (kirjautunut ohjataan /ravintolat). */}
          <div className="landing-auth">
            <Link to="/login" state={{ from: '/ravintolat' }} className="landing-auth__login">
              Kirjaudu
            </Link>
            <Link to="/register" state={{ from: '/ravintolat' }} className="landing-auth__register">
              Rekisteröidy
            </Link>
          </div>
        </header>
      </div>
      <section className="landing-hero landing-hero--photo">
        <div className="landing-hero__center">
          <h1 className="landing-hero__title">
            {/* Pisteet punaisella kuten logon i:n piste (13.12.2026). */}
            <span className="landing-hero__line">Ruoka kotiin<span className="landing-hero__dot">.</span></span>{' '}
            <span className="landing-hero__line">Sinun <span className="landing-hero__accent">hinnallasi</span>.</span>
          </h1>
          <p className="landing-hero__lead">
            Kirjoita osoitteesi ja katso, mitkä ravintolat toimittavat sinulle.
          </p>

          <form className="landing-address" onSubmit={handleSubmit} role="search">
            <div className="landing-address__field">
              <MapPin size={20} strokeWidth={2} aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={handleChange}
                onFocus={() => results.length && setOpen(true)}
                onBlur={() => setOpen(false)}
                placeholder="Kirjoita toimitusosoite"
                aria-label="Toimitusosoite"
                autoComplete="off"
              />
              <button
                type="button"
                className="landing-address__locate"
                onClick={useMyLocation}
                disabled={busy}
                aria-label="Käytä nykyistä sijaintia"
                title="Käytä nykyistä sijaintia"
              >
                <LocateFixed size={19} strokeWidth={2} aria-hidden="true" />
              </button>
              <button type="submit" className="landing-address__submit" disabled={busy}>
                {busy ? 'Haetaan…' : 'Etsi ruokaa'}
              </button>
            </div>
            {open && results.length > 0 && (
              <ul className="landing-address__results">
                {results.map((r) => (
                  <li key={r.id}>
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(r)}>
                      <MapPin size={16} strokeWidth={1.9} aria-hidden="true" />
                      <span>
                        <strong>{r.label}</strong>
                        <span>{r.full}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {error && <p className="landing-address__error">{error}</p>}
          </form>

          {/* Hillitty tekstirivi, ei laatikkoa (13.12.2026). */}
          <p className="landing-account">
            Onko sinulla jo tili?{' '}
            <Link to="/login" state={{ from: '/ravintolat' }}>
              Kirjaudu sisään
            </Link>
          </p>
        </div>
      </section>

      <Footer />

      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
    </div>
  )
}
