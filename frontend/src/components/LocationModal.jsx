import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, House, LocateFixed, MapPin, Navigation, Pencil, Plus, Search } from 'lucide-react'
import {
  SEARCH_DEBOUNCE_MS,
  currentPosition,
  geocodeAddress,
  resolveSuggestion,
  reverseGeocode,
  searchAddresses,
} from '../lib/geocode.js'
import {
  OUTSIDE_SERVICE_AREA_MESSAGE,
  getDeliveryAddress,
  isInServiceArea,
  saveDeliveryAddress,
} from '../lib/deliveryAddress.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { splitAddress } from '../lib/format.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import AddressPinMap from './AddressPinMap.jsx'
import LocationArrow from './LocationArrow.jsx'
import './LocationModal.css'

// Pyyhkäisy alas sulkee ikkunan puhelimella (käyttäjä 1.1.2027), samat rajat kuin BottomSheetissä.
const LEAVE_MS = 260
const CLOSE_DRAG_PX = 90
const CLOSE_VELOCITY = 0.5 // px/ms
const DRAG_SLOP_PX = 6

// Toimitusosoitteen valinta. Kaksi tilaa:
//   welcome - aukeaa itsestään kun ravintola avataan ilman tallennettua
//             osoitetta (AddressGate). Ohitettavissa - kysytään taas seuraavalla
//             ravintolalla.
//   change  - headerin osoitenapista, vaihtaa tallennetun osoitteen.
//
// Woltin mallin mukaan (käyttäjän mallikuva 10.11.2026) kaksi näkymää:
//   list   - tallennetut osoitteet Valitse-napeilla, "Lisää uusi osoite" ja
//            "Käytä nykyistä sijaintia".
//   search - uuden osoitteen haku.
//   map    - osoitteen valinta kartalta (AddressPinMap).
//
// Osoite tallennetaan selaimeen (lib/deliveryAddress.js), ei tilille - se
// kysytään jo ennen kirjautumista. Kassa esitäyttää toimitusosoitteen siitä.
function LocationModal({ mode = 'change', onClose }) {
  const { customer } = useAuth()
  const current = getDeliveryAddress()
  const [view, setView] = useState('list')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [chosen, setChosen] = useState(null)
  const [error, setError] = useState('')
  const [locating, setLocating] = useState(false)
  const debounceRef = useRef(null)
  const inputRef = useRef(null)
  const isWelcome = mode === 'welcome'
  // Puhelimella etusivun ilme (käyttäjä 1.1.2027): katu ja kaupunki eri riveillä kuten osoiterivillä.
  const phone = useIsMobile('(max-width: 560px)')
  const currentParts = splitAddress(current?.full)
  const currentCity = [currentParts.postalCode, currentParts.city].filter(Boolean).join(' ')

  // Hakunäkymässä kenttä kohdistetaan heti.
  useEffect(() => {
    // Puhelimella ei kohdisteta automaattisesti, ettei näppäimistö ponnahda
    // heti esiin (käyttäjä 22.12.2026) - käyttäjä napauttaa kenttää itse.
    if (view === 'search' && !window.matchMedia('(max-width: 639px)').matches) inputRef.current?.focus()
  }, [view])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  const sheetRef = useRef(null)
  const [leaving, setLeaving] = useState(false)

  // Puhelimella ikkuna liukuu ensin alas.
  function dismiss() {
    if (phone) setLeaving(true)
    else onClose()
  }

  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!leaving) return undefined
    const timer = setTimeout(() => onCloseRef.current(), LEAVE_MS)
    return () => clearTimeout(timer)
  }, [leaving])

  // Ikkuna seuraa sormea alaspäin. Karttaa vedetään sormella, joten siitä ei suljeta,
  // eikä silloin, kun ikkunan omaa sisältöä on vieritetty.
  useEffect(() => {
    const sheet = sheetRef.current
    if (!phone || !sheet) return undefined
    let start = null
    let dragging = false
    let offset = 0

    const place = (y, transition) => {
      sheet.style.animation = 'none'
      sheet.style.transition = transition
      sheet.style.transform = y ? `translateY(${y}px)` : ''
    }
    const onStart = (e) => {
      const blocked = e.touches.length !== 1 || sheet.scrollTop > 0 || e.target.closest('.address-pin-map__frame')
      start = blocked ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, time: e.timeStamp }
      dragging = false
      offset = 0
    }
    const onMove = (e) => {
      if (!start) return
      const dx = e.touches[0].clientX - start.x
      const dy = e.touches[0].clientY - start.y
      if (!dragging) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= DRAG_SLOP_PX) return
        if (dy < 0 || Math.abs(dx) > Math.abs(dy)) {
          start = null
          return
        }
        dragging = true
      }
      if (e.cancelable) e.preventDefault()
      offset = Math.max(0, dy)
      place(offset, 'none')
    }
    const onEnd = (e) => {
      if (!start) return
      const velocity = offset / Math.max(1, e.timeStamp - start.time)
      start = null
      if (!dragging) return
      dragging = false
      if (e.type === 'touchend' && (offset > CLOSE_DRAG_PX || velocity > CLOSE_VELOCITY)) setLeaving(true)
      else place(0, 'transform 0.25s cubic-bezier(0.32, 0.72, 0, 1)')
    }

    sheet.addEventListener('touchstart', onStart, { passive: true })
    sheet.addEventListener('touchmove', onMove, { passive: false })
    sheet.addEventListener('touchend', onEnd)
    sheet.addEventListener('touchcancel', onEnd)
    return () => {
      sheet.removeEventListener('touchstart', onStart)
      sheet.removeEventListener('touchmove', onMove)
      sheet.removeEventListener('touchend', onEnd)
      sheet.removeEventListener('touchcancel', onEnd)
    }
  }, [phone])

  useEffect(() => {
    const sheet = sheetRef.current
    if (!leaving || !sheet) return
    sheet.style.animation = 'none'
    sheet.style.transition = `transform ${LEAVE_MS}ms cubic-bezier(0.4, 0, 1, 1)`
    sheet.getBoundingClientRect() // alkuasento ennen siirtymää
    sheet.style.transform = 'translateY(100%)'
  }, [leaving])

  function openSearch(prefill = '') {
    setQuery(prefill)
    setResults([])
    setChosen(null)
    setError('')
    setView('search')
  }

  function backToList() {
    setResults([])
    setChosen(null)
    setError('')
    setView('list')
  }

  function openMap() {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    setResults([])
    setError('')
    setView('map')
  }

  function handleQueryChange(e) {
    const next = e.target.value
    setQuery(next)
    setChosen(null)
    setError('')

    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (next.trim().length < 3) {
      setResults([])
      return
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const found = await searchAddresses(next)
        setResults(found)
        if (found.length === 0) setError('Osoitetta ei löytynyt. Kokeile kirjoittaa kadun nimi ja numero.')
      } catch {
        setResults([])
        setError('Osoitehaku ei juuri nyt vastaa. Yritä hetken päästä uudelleen.')
      } finally {
        setSearching(false)
      }
    }, SEARCH_DEBOUNCE_MS)
  }

  // Vain Kuopion alueen osoitteet (käyttäjän pyyntö 2.11.2026).
  function choose(address) {
    if (!isInServiceArea(address)) {
      setChosen(null)
      setResults([])
      setError(OUTSIDE_SERVICE_AREA_MESSAGE)
      return false
    }
    setChosen(address)
    setQuery(address.full)
    setResults([])
    setError('')
    return true
  }

  // Listanäkymän valinnat tallentuvat heti ilman erillistä vahvistusta.
  function chooseAndSave(address) {
    if (!choose(address)) return
    saveDeliveryAddress(address)
    onClose()
  }

  // Googlen hakuehdotuksella ei ole vielä koordinaatteja - ne haetaan valittaessa.
  async function chooseSuggestion(suggestion) {
    setQuery(suggestion.full)
    setResults([])
    setError('')
    setSearching(true)
    try {
      const address = await resolveSuggestion(suggestion)
      if (address) choose(address)
      else setError('Osoitteen sijaintia ei löytynyt. Kokeile toista hakutulosta.')
    } catch {
      setError('Osoitehaku ei juuri nyt vastaa. Yritä hetken päästä uudelleen.')
    } finally {
      setSearching(false)
    }
  }

  async function useMyLocation() {
    setError('')
    setLocating(true)
    try {
      const coords = await currentPosition()
      chooseAndSave(await reverseGeocode(coords.lat, coords.lng))
    } catch (err) {
      setError(`${err.message} Voit myös lisätä osoitteen käsin.`)
    } finally {
      setLocating(false)
    }
  }

  // Profiilin osoite on pelkkää tekstiä ilman koordinaatteja, joten se haetaan
  // kerran osoitehausta ennen kuin sitä voi käyttää etäisyyksiin.
  async function useProfileAddress() {
    setError('')
    setSearching(true)
    try {
      const address = await geocodeAddress(customer.address)
      if (address) chooseAndSave(address)
      else setError('Profiilisi osoitetta ei löytynyt kartalta. Lisää osoite käsin.')
    } catch {
      setError('Osoitehaku ei juuri nyt vastaa. Yritä hetken päästä uudelleen.')
    } finally {
      setSearching(false)
    }
  }

  function confirm() {
    if (!chosen) return
    saveDeliveryAddress(chosen)
    onClose()
  }

  const sameAsCurrent = (text) => current && text && current.full?.toLowerCase() === text.toLowerCase()
  const showProfile = customer?.address && !sameAsCurrent(customer.address)

  return (
    <div
      className={`location-modal-backdrop${leaving ? ' is-leaving' : ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div ref={sheetRef} className="location-modal" role="dialog" aria-modal="true" aria-labelledby="location-modal-title">
        {/* Puhelimella ei ✕:ää (käyttäjä 1.1.2027): ikkuna suljetaan pyyhkäisemällä, kahvasta tai taustasta. */}
        {phone && <button type="button" className="location-modal__handle" aria-label="Sulje" onClick={dismiss} />}
        <div className="location-modal__top">
          {/* Ei ✕:ää (käyttäjä 1.1.2027): suljetaan taustasta, Escillä tai pyyhkäisemällä. */}
          {view === 'list' ? (
            !phone && <button type="button" className="hidden-close" aria-label="Sulje" onClick={dismiss} />
          ) : (
            <button
              type="button"
              className="location-modal__icon-btn"
              aria-label="Takaisin"
              onClick={view === 'map' ? () => setView('search') : backToList}
            >
              <ArrowLeft size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          )}
          {/* Otsikko samalla rivillä sulkunapin kanssa (käyttäjän pyyntö 10.11.2026). */}
          <h2 className="location-modal__title" id="location-modal-title">
            {view === 'list' ? 'Minne ruoka tuodaan?' : view === 'map' ? 'Valitse kartalta' : 'Lisää osoite'}
          </h2>
        </div>

        {view === 'list' ? (
          <>
            <div className="location-modal__saved">
              {current && (
                <div className="location-modal__saved-row">
                  <span className="location-modal__pin" aria-hidden="true">
                    {phone ? <LocationArrow /> : <MapPin size={18} strokeWidth={2.2} />}
                  </span>
                  <span className="location-modal__saved-text">
                    <strong>
                      <span>{(phone && currentCity && currentParts.street) || current.label || 'Nykyinen'}</span>
                      <Check size={14} strokeWidth={2.6} aria-label="Valittu" />
                    </strong>
                    <span>{(phone && currentCity) || current.full}</span>
                  </span>
                  <button
                    type="button"
                    className="location-modal__edit"
                    aria-label="Muokkaa osoitetta"
                    onClick={() => openSearch(current.full)}
                  >
                    <Pencil size={16} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  <button type="button" className="location-modal__pick" onClick={dismiss}>
                    Valitse
                  </button>
                </div>
              )}

              {showProfile && (
                <div className="location-modal__saved-row">
                  <span className="location-modal__pin" aria-hidden="true">
                    <House size={18} strokeWidth={2.2} />
                  </span>
                  <span className="location-modal__saved-text">
                    <strong>Koti</strong>
                    <span>{customer.address}</span>
                  </span>
                  <button
                    type="button"
                    className="location-modal__edit"
                    aria-label="Muokkaa osoitetta"
                    onClick={() => openSearch(customer.address)}
                  >
                    <Pencil size={16} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="location-modal__pick"
                    onClick={useProfileAddress}
                    disabled={searching}
                  >
                    {searching ? 'Haetaan…' : 'Valitse'}
                  </button>
                </div>
              )}
            </div>

            {/* Uusi ulkoasu (käyttäjä 22.12.2026, vanha oli liian matala):
                hakukenttä heti ylhäällä ja sijaintirivi pyöreällä ikonilla ja
                selitteellä. 23.12.2026: hakukenttä poistettu, haku avautuu
                "Lisää uusi osoite" -rivistä. */}
            <div className="location-modal__actions location-modal__actions--v2">
              <button type="button" className="location-modal__action-v2" onClick={useMyLocation} disabled={locating}>
                <span className="location-modal__action-icon" aria-hidden="true">
                  {locating ? (
                    <span className="location-modal__spinner" />
                  ) : (
                    phone ? <LocateFixed size={21} strokeWidth={2.2} /> : <Navigation size={19} strokeWidth={2.2} />
                  )}
                </span>
                <span className="location-modal__action-text">
                  <strong>{locating ? 'Paikannetaan…' : 'Käytä nykyistä sijaintia'}</strong>
                  <span>Näet heti lähimmät ravintolat</span>
                </span>
              </button>
              <button type="button" className="location-modal__action-v2" onClick={() => openSearch()}>
                <span className="location-modal__action-icon" aria-hidden="true">
                  <Plus size={20} strokeWidth={2.2} />
                </span>
                <span className="location-modal__action-text">
                  <strong>Lisää uusi osoite</strong>
                  <span>Koti, työpaikka tai muu paikka</span>
                </span>
              </button>
            </div>

            {error && (
              <p className="location-modal__error" role="alert">
                {error}
              </p>
            )}

            {isWelcome && (
              <button type="button" className="location-modal__skip" onClick={dismiss}>
                Selaa ilman osoitetta
              </button>
            )}
          </>
        ) : view === 'map' ? (
          <AddressPinMap
            initial={chosen ?? (Number.isFinite(current?.lat) && Number.isFinite(current?.lng) ? current : null)}
            onSave={chooseAndSave}
          />
        ) : (
          <>
            <div className="location-modal__field">
              <Search className="location-modal__field-icon" size={18} strokeWidth={2.2} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleQueryChange}
                placeholder="Hae katuosoitetta"
                aria-label="Hae katuosoitetta"
                autoComplete="street-address"
              />

              {searching && <span className="location-modal__searching">Haetaan…</span>}
            </div>

            {/* Lista on kentän alla normaalissa järjestyksessä eikä kelluvana:
                ikkuna vierittyy, joten kelluva lista leikkautuisi sen alareunaan. */}
            {results.length > 0 && (
              <ul className="location-modal__results">
                {results.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chooseSuggestion(result)}
                    >
                      <MapPin size={16} strokeWidth={1.9} aria-hidden="true" />
                      <span>
                        <strong>{result.label}</strong>
                        <span>{result.full}</span>
                      </span>
                    </button>
                  </li>
                ))}
                {/* Googlen ehdot: ilman Google-karttaa näytetyissä hakutuloksissa
                    pitää mainita Google Maps lähteenä. */}
                {results.some((result) => result.placeId) && (
                  <li className="location-modal__attribution">Google Maps</li>
                )}
              </ul>
            )}

            {error && (
              <p className="location-modal__error" role="alert">
                {error}
              </p>
            )}

            {chosen && (
              <button type="button" className="location-modal__submit" onClick={confirm}>
                Tallenna osoite
              </button>
            )}

            {results.length === 0 && (
              <button type="button" className="location-modal__map-btn" onClick={openMap}>
                {chosen ? 'Tarkenna kartalla' : 'Valitse kartalta'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default LocationModal
