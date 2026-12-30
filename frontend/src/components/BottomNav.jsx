import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { OPEN_CART_EVENT } from './CartLink.jsx'
import './BottomNav.css'

// Puhelimen alapalkki Bolt Foodin mallin mukaan (käyttäjä 30.12.2026): koti, ostoskori,
// haku, tilaukset ja tili ilman tekstejä. Avoinna oleva sivu näkyy täytettynä kuvakkeena. Näkyy etusivulla,
// tyhjässä korissa, tilauslistassa ja tilisivulla. Käynnissä olevan tilauksen musta palkki on tämän päällä.
function NavIcon({ name, active }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {name === 'home' && (
        <path {...line} fill={active ? 'currentColor' : 'none'} d="M4 10.2 12 4l8 6.2V20h-5.3v-5.6H9.3V20H4Z" />
      )}
      {name === 'cart' && (
        <g {...line}>
          <path fill={active ? 'currentColor' : 'none'} d="M4.3 7.6h15.4L21 20.8H3Z" />
          <path d="M8.4 7.4a3.6 4.4 0 0 1 7.2 0" />
          <path stroke={active ? '#fff' : 'currentColor'} d="M8.4 11.2a3.6 3.6 0 0 0 7.2 0" />
        </g>
      )}
      {name === 'search' && (
        <g {...line}>
          <circle cx="11.2" cy="11.2" r="7.9" />
          <path d="m17 17 4.2 4.2" />
        </g>
      )}
      {name === 'orders' && (
        <>
          <path {...line} fill={active ? 'currentColor' : 'none'} d="M5 3h14v18l-2.33-1.8L14.33 21 12 19.2 9.67 21l-2.34-1.8L5 21Z" />
          <path {...line} stroke={active ? '#fff' : 'currentColor'} d="M9 8h4M9 12.2h6" />
        </>
      )}
      {name === 'account' && (
        <>
          <circle {...line} fill={active ? 'currentColor' : 'none'} cx="12" cy="12" r="9.8" />
          <g {...line} stroke={active ? '#fff' : 'currentColor'}>
            <circle cx="12" cy="9.4" r="2.5" />
            <path d="M5.6 17.2c3.6-2.3 9.2-2.3 12.8 0" />
          </g>
        </>
      )}
    </svg>
  )
}

// onSearch: etusivu avaa haun itse, muilta sivuilta siirrytään etusivun hakuun.
function BottomNav({ onSearch }) {
  const { isAuthenticated } = useAuth()
  const { count } = useCart()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  function page(name, label, to) {
    const active = pathname === to
    // Tilaukset ja tili vaativat kirjautumisen: sen jälkeen jatketaan
    // valitulle sivulle (overHome: taustalla etusivu, App.jsx).
    const needsLogin = name !== 'home' && !isAuthenticated
    return (
      <Link
        to={needsLogin ? '/login' : to}
        state={needsLogin ? { from: to, overHome: true } : undefined}
        className="bottom-nav__item"
        aria-label={label}
        aria-current={active ? 'page' : undefined}
        onClick={(e) => {
          if (!active) return
          e.preventDefault()
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      >
        <NavIcon name={name} active={active} />
      </Link>
    )
  }

  return (
    <nav className="bottom-nav" aria-label="Päävalikko">
      {page('home', 'Koti', '/ravintolat')}
      {/* Täysi kori avaa ostoskoripaneelin, tyhjä kori tai sivu ilman paneelia vie korisivulle. */}
      <Link
        to="/ostoskori"
        className="bottom-nav__item"
        aria-label={count > 0 ? `Ostoskori, ${count} ${count === 1 ? 'tuote' : 'tuotetta'}` : 'Ostoskori'}
        aria-current={pathname === '/ostoskori' ? 'page' : undefined}
        onClick={(e) => {
          const handled = !window.dispatchEvent(new Event(OPEN_CART_EVENT, { cancelable: true }))
          if (handled) e.preventDefault()
        }}
      >
        <NavIcon name="cart" active={pathname === '/ostoskori'} />
        {count > 0 && <span className="bottom-nav__badge">{count}</span>}
      </Link>
      <button
        type="button"
        className="bottom-nav__item"
        aria-label="Haku"
        onClick={onSearch ?? (() => navigate('/ravintolat', { state: { openSearch: true } }))}
      >
        <NavIcon name="search" />
      </button>
      {page('orders', 'Tilaukset', '/omat-tilaukset')}
      {page('account', 'Tili', '/asetukset')}
    </nav>
  )
}

export default BottomNav
