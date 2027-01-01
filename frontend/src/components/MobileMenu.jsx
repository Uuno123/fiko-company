import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { Bell, Bike, ChevronRight, CreditCard, Info, Lock, LogOut, MapPin, ReceiptText, Search, Store, User } from 'lucide-react'
import BottomSheet from './BottomSheet.jsx'
import DelivoLogo from './DelivoLogo.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { splitAddress } from '../lib/format.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import './MobileMenu.css'

const LEAVE_MS = 240
// Osoiteikkuna avataan vasta, kun valikko on liukunut pois (BottomSheet 280 ms).
const AFTER_CLOSE_MS = 300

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

// Valikon rivi: linkki, sähköpostilinkki tai toiminto. value näkyy rivin oikeassa reunassa.
function MenuRow({ icon: Icon, label, value, to, href, action, onClose }) {
  const content = (
    <>
      <Icon size={22} strokeWidth={1.9} aria-hidden="true" />
      <span className="mobile-menu__label">{label}</span>
      {value && <span className="mobile-menu__value">{value}</span>}
    </>
  )
  if (to) return <Link to={to} className="mobile-menu__link" onClick={onClose}>{content}</Link>
  if (href) return <a href={href} className="mobile-menu__link" onClick={onClose}>{content}</a>
  return (
    <button type="button" className="mobile-menu__link" onClick={() => { onClose(); action() }}>
      {content}
    </button>
  )
}

// Leveällä näytöllä valikko on sivupaneeli, joka suljetaan taustasta tai Escillä.
// side: paneeli aukeaa siltä reunalta, jolla sen nappi on.
function SidePanel({ side, onClose, children }) {
  const [leaving, setLeaving] = useState(false)
  const close = () => setLeaving(true)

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

  return (
    <div className={`mobile-menu${side === 'right' ? ' mobile-menu--right' : ''}${leaving ? ' is-leaving' : ''}`}>
      <div className="mobile-menu__backdrop" onClick={close} />
      <nav className="mobile-menu__panel" aria-label="Valikko">
        <button type="button" className="hidden-close" aria-label="Sulje valikko" onClick={close} />
        {children(close)}
      </nav>
    </div>
  )
}

// Puhelimella valikko täyttää näytön ja suljetaan kuten muutkin ikkunat: pyyhkäisy alas
// tai kahva (käyttäjä 1.1.2027). Sisältö käyttäjän mallikuvan mukaan: kirjautumiskortti,
// kuvakkeelliset rivit ryhmissä ja alareunassa sovellus.
export default function MobileMenu({ onClose, side = 'left', ...props }) {
  const phone = useIsMobile('(max-width: 639px)')
  const content = (close) => <MenuContent {...props} close={close} />
  // Portaali bodyyn: valikko avataan myös headerin sisältä.
  return createPortal(
    phone ? (
      <BottomSheet full onClose={onClose} labelledBy="menu-title">
        {content}
      </BottomSheet>
    ) : (
      <SidePanel side={side} onClose={onClose}>
        {content}
      </SidePanel>
    ),
    document.body,
  )
}

function MenuContent({ close, onOpenApp, onOpenSearch }) {
  const { isAuthenticated, customer, signOut } = useAuth()
  const location = useLocation()
  const firstName = customer?.name?.split(' ')[0]
  const address = useDeliveryAddress()
  const street = address ? splitAddress(address.full).street || address.label : 'Lisää osoite'
  const addressRow = { icon: MapPin, label: 'Toimitusosoite', value: street, action: () => setTimeout(openAddressPicker, AFTER_CLOSE_MS) }
  // Kuljettajaksi ja ravintolan lisäys avaavat sähköpostin, koska omia sivuja ei vielä ole.
  // "Yrityksille" poistettu (käyttäjä 1.1.2027): yritystilauksia ei ole vielä.
  const groups = isAuthenticated
    ? [
        // Profiilin linkit ylimpinä (käyttäjä 1.1.2027), samat kuin Oma tili -sivulla (AccountHub).
        [
          { icon: User, to: '/asetukset/tiedot', label: 'Omat tiedot' },
          { icon: ReceiptText, to: '/omat-tilaukset', label: 'Tilaukset' },
          { icon: CreditCard, to: '/asetukset/maksutavat', label: 'Maksutavat' },
          { icon: Bell, to: '/asetukset/ilmoitukset', label: 'Ilmoitukset' },
          { icon: Lock, to: '/asetukset/salasana', label: 'Salasana' },
        ],
        [addressRow],
        [
          { icon: Info, to: '/asetukset/asiakaspalvelu', label: 'Asiakaspalvelu' },
          ...(onOpenSearch ? [{ icon: Search, action: onOpenSearch, label: 'Haku' }] : []),
          { icon: LogOut, action: signOut, label: 'Kirjaudu ulos' },
        ],
      ]
    : [
        [{ icon: Info, href: 'mailto:tuki@bidrop.fi', label: 'Tarvitsetko apua?' }],
        [addressRow],
        [
          { icon: Bike, href: 'mailto:tuki@bidrop.fi?subject=Kuljettajaksi%20Bidropiin', label: 'Ryhdy kuljettajaksi' },
          { icon: Store, href: 'mailto:tuki@bidrop.fi?subject=Kumppaniksi%20Bidropiin', label: 'Lisää ravintolasi' },
        ],
      ]

  return (
    <>
        <h2 className="mobile-menu__title" id="menu-title">
          Oma tili<i>.</i>
        </h2>

        {isAuthenticated ? (
          <Link to="/asetukset" className="mobile-menu__card" onClick={close}>
            <strong>Hei{firstName ? ` ${firstName}` : ''}</strong>
            <span className="mobile-menu__manage">
              Hallinnoi tiliä
              <ChevronRight size={15} strokeWidth={2.6} aria-hidden="true" />
            </span>
            <img src="/bidrop-lepakko.webp" alt="" />
          </Link>
        ) : (
          <div className="mobile-menu__card">
            <strong>Liity Bidropiin</strong>
            <ul>
              <li>Tilaa nopeammin</li>
              <li>Seuraa tilausta kartalla</li>
              <li>Tallenna suosikit</li>
            </ul>
            <img src="/bidrop-lepakko.webp" alt="" />
            {/* Kirjautuminen ja rekisteröityminen ovat samalla sivulla (26.12.2026). */}
            <Link to="/login" state={{ from: location.pathname + location.search }} className="mobile-menu__join" onClick={close}>
              Kirjaudu tai liity
            </Link>
          </div>
        )}

        {groups.map((rows) => (
          <ul key={rows[0].label} className="mobile-menu__group">
            {rows.map((row) => (
              <li key={row.label}>
                <MenuRow {...row} onClose={close} />
              </li>
            ))}
          </ul>
        ))}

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
    </>
  )
}
