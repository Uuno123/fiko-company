import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import DelivoLogo from './DelivoLogo.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import './MobileMenu.css'

const LEAVE_MS = 240
// Pyyhkäisy reunaa kohti sulkee valikon (käyttäjä 29.12.2026): näin pitkä veto
// tai nopea liike riittää, muuten valikko palaa auki.
const CLOSE_DRAG_PX = 90
const CLOSE_VELOCITY = 0.25 // px/ms
const DRAG_SLOP_PX = 6

const STORES = [
  {
    id: 'ios',
    sub: 'Lataa',
    label: 'App Storesta',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
      </svg>
    ),
  },
  {
    id: 'android',
    sub: 'SAATAVANA',
    label: 'Google Playssa',
    // Nelivärinen Play-kolmio kuten kaupan virallisessa merkissä.
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3.6 1.8 13.4 11.9 3.6 22c-.3-.2-.5-.6-.5-1V2.8c0-.4.2-.8.5-1Z" fill="#00a0ff" />
        <path d="M3.6 1.8 16.8 9.1l-3.4 2.8L3.6 1.8Z" fill="#00d95f" />
        <path d="m16.8 9.1 3.6 2c.7.4.7 1.4 0 1.8l-3.6 2-3.4-3 3.4-2.8Z" fill="#ffd500" />
        <path d="M3.6 22 13.4 11.9l3.4 3L3.6 22Z" fill="#ff3a44" />
      </svg>
    ),
  },
]

// Puhelimen hamburger-valikko. Uusi ilme 26.12.2026 (käyttäjä: "elegantti
// Bidrop-tyyli"): tervehdys punaisella pisteellä, isot tekstilinkit ilman
// ikoneita ja laatikoita, alareunassa sovellus ja uloskirjautuminen.
// side: valikko aukeaa siltä reunalta, jolla sen nappi on (etusivulla oikealta, 1.1.2027).
export default function MobileMenu({ onClose, onOpenApp, onOpenSearch, side = 'left' }) {
  const direction = side === 'right' ? 1 : -1
  const { isAuthenticated, customer, signOut } = useAuth()
  const location = useLocation()
  const [leaving, setLeaving] = useState(false)
  const close = () => setLeaving(true)
  const rootRef = useRef(null)
  const panelRef = useRef(null)
  const backdropRef = useRef(null)

  useEffect(() => {
    if (!leaving) return undefined
    const timer = setTimeout(onClose, LEAVE_MS)
    return () => clearTimeout(timer)
  }, [leaving, onClose])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && setLeaving(true)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  // Valikko seuraa sormea suoraan tyylin kautta. Liikkeen suunta ratkaistaan
  // alussa: pystysuunta vierittää valikkoa, reunaa kohti vetää sitä kiinni.
  useEffect(() => {
    const root = rootRef.current
    const panel = panelRef.current
    const backdrop = backdropRef.current
    let start = null
    let dragging = false
    let offset = 0

    const place = (x, opacity, transition) => {
      for (const el of [panel, backdrop]) {
        el.style.animation = 'none'
        el.style.transition = transition
      }
      panel.style.transform = `translateX(${x}px)`
      backdrop.style.opacity = opacity
    }
    const onStart = (e) => {
      start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, time: e.timeStamp } : null
      dragging = false
      offset = 0
    }
    const onMove = (e) => {
      if (!start) return
      const dx = (e.touches[0].clientX - start.x) * direction // + = kohti reunaa
      const dy = e.touches[0].clientY - start.y
      if (!dragging) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) <= DRAG_SLOP_PX) return
        if (dx < 0 || Math.abs(dy) > Math.abs(dx)) {
          start = null
          return
        }
        dragging = true
      }
      if (e.cancelable) e.preventDefault()
      offset = Math.max(0, dx)
      place(offset * direction, Math.max(0, 1 - offset / panel.offsetWidth), 'none')
    }
    const onEnd = (e) => {
      if (!start) return
      const velocity = offset / Math.max(1, e.timeStamp - start.time)
      start = null
      if (!dragging) return
      dragging = false
      const away = offset > CLOSE_DRAG_PX || velocity > CLOSE_VELOCITY
      place(away ? panel.offsetWidth * direction : 0, away ? 0 : 1, `transform ${LEAVE_MS}ms ease, opacity ${LEAVE_MS}ms ease`)
      if (away) setLeaving(true)
    }

    root.addEventListener('touchstart', onStart, { passive: true })
    root.addEventListener('touchmove', onMove, { passive: false })
    root.addEventListener('touchend', onEnd)
    root.addEventListener('touchcancel', onEnd)
    return () => {
      root.removeEventListener('touchstart', onStart)
      root.removeEventListener('touchmove', onMove)
      root.removeEventListener('touchend', onEnd)
      root.removeEventListener('touchcancel', onEnd)
    }
  }, [direction])

  const firstName = customer?.name?.split(' ')[0]
  // Haku avaa sivun oman hakunäkymän. Yrityksille ja Kumppaneille avaavat
  // sähköpostin, koska omia sivuja ei vielä ole.
  const links = isAuthenticated
    ? [
        // Profiilin linkit ylimpinä (käyttäjä 1.1.2027), samat kuin Oma tili -sivulla (AccountHub).
        { to: '/asetukset/tiedot', label: 'Omat tiedot' },
        { to: '/omat-tilaukset', label: 'Tilaukset' },
        { to: '/asetukset/maksutavat', label: 'Maksutavat' },
        { to: '/asetukset/ilmoitukset', label: 'Ilmoitukset' },
        { to: '/asetukset/salasana', label: 'Salasana' },
        { to: '/asetukset/asiakaspalvelu', label: 'Asiakaspalvelu' },
        ...(onOpenSearch ? [{ action: onOpenSearch, label: 'Haku' }] : []),
      ]
    : [
        { href: 'mailto:tuki@bidrop.fi?subject=Bidrop%20yrityksille', label: 'Yrityksille' },
        { href: 'mailto:tuki@bidrop.fi?subject=Kumppaniksi%20Bidropiin', label: 'Kumppaneille' },
        { href: 'mailto:tuki@bidrop.fi', label: 'Asiakastuki' },
      ]

  return (
    <div ref={rootRef} className={`mobile-menu${side === 'right' ? ' mobile-menu--right' : ''}${leaving ? ' is-leaving' : ''}`}>
      <div ref={backdropRef} className="mobile-menu__backdrop" onClick={close} />
      <nav ref={panelRef} className="mobile-menu__panel" aria-label="Valikko">
        {isAuthenticated ? (
          <Link to="/asetukset" className="mobile-menu__hello" onClick={close}>
            <strong>
              Hei{firstName ? ` ${firstName}` : ''}
              <i>.</i>
            </strong>
            <span>Hallinnoi tiliä</span>
          </Link>
        ) : (
          <>
            <p className="mobile-menu__hello">
              <strong>
                Tervetuloa<i>.</i>
              </strong>
            </p>
            {/* Kirjautuminen ja rekisteröityminen ovat samalla sivulla (26.12.2026). */}
            <Link to="/login" state={{ from: location.pathname + location.search }} className="mobile-menu__join" onClick={close}>
              Kirjaudu tai liity
            </Link>
          </>
        )}

        <ul className="mobile-menu__list">
          {links.map(({ to, href, action, label }) => (
            <li key={label}>
              {action ? (
                <button
                  type="button"
                  className="mobile-menu__link"
                  onClick={() => {
                    close()
                    action()
                  }}
                >
                  {label}
                </button>
              ) : href ? (
                <a href={href} className="mobile-menu__link" onClick={close}>
                  {label}
                </a>
              ) : (
                <Link to={to} className="mobile-menu__link" onClick={close}>
                  {label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        {isAuthenticated && (
          <button
            type="button"
            className="mobile-menu__signout"
            onClick={() => {
              close()
              signOut()
            }}
          >
            Kirjaudu ulos
          </button>
        )}

        {/* Sovellus ei ole vielä kaupoissa: napit avaavat "tulossa pian" -ikkunan. */}
        <div className="mobile-menu__app">
          <div className="mobile-menu__app-row">
            <span className="mobile-menu__app-icon" aria-hidden="true">
              <DelivoLogo />
            </span>
            <p>
              <strong>Bidrop-sovellus</strong>
              Tulossa pian
            </p>
          </div>
          {onOpenApp && (
            <div className="mobile-menu__stores">
              {STORES.map(({ id, label, sub, icon }) => (
                <button
                  key={id}
                  type="button"
                  className="mobile-menu__store"
                  onClick={() => {
                    close()
                    onOpenApp()
                  }}
                >
                  {icon}
                  <span>
                    <small>{sub}</small>
                    {label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>
    </div>
  )
}
