import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Search, Smartphone, User } from 'lucide-react'
import CartIcon from './CartIcon.jsx'
import CartLink from './CartLink.jsx'
import Header from './Header.jsx'
import MobileMenu from './MobileMenu.jsx'
import BottomSheet from './BottomSheet.jsx'
import SearchDialog from './SearchDialog.jsx'
import HomeMobileTop from './HomeMobileTop.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { formatPrice } from '../lib/format.js'
import { useAddressSlide } from '../lib/useAddressSlide.js'

// Täsmälleen sama header kuin etusivulla (käyttäjän pyyntö 13.11.2026):
// kaikilla sivuilla paitsi ostoskorissa ja kassalla. Etusivun headerin tyylit
// ovat Home.css:ssä .page--home-luokan alla, joten kääre saa saman luokan;
// display: contents pitää headerin sticky-käytöksen ennallaan.
// Vain isolla näytöllä (käyttäjä 13.11.2026: "ei mobiilissa"): kapealla
// näytöllä sivun entinen header (hakusivuilla osoite + haku, muilla perus).
const COMPACT_QUERY = '(max-width: 780px)'

// search: sivun oma hakukenttä (hakutulokset, kategoria), muuten paikallinen.
// slideAddress: osoiterivi piiloon alas ja esiin ylös vieritettäessä (tyhjä kori).
// homeLook: puhelimella etusivun uusi yläosa (1.1.2027): Kirjaudu ja valikko oikealla,
// osoite nuolella. onPhoneSearch: sivun oma koko ruudun haku.
// alwaysHome: myös puhelimella etusivun header (hakusivu, käyttäjän pyyntö 10.12.2026).
export default function MainHeader({ search, flatUntilScroll, alwaysHome = false, mobileTop = true, slideAddress = false, homeLook = false, onPhoneSearch }) {
  const cart = useCart()
  // Ostoskorisivulla ei ostoskorinappia (käyttäjä 24.12.2026).
  const location = useLocation()
  const onCartPage = location.pathname.startsWith('/ostoskori')
  const { customer, isAuthenticated } = useAuth()
  const customerInitials = (() => {
    const parts = customer?.name?.trim().split(/\s+/).filter(Boolean) ?? []
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    return (parts[0]?.[0] || customer?.email?.[0] || '?').toUpperCase()
  })()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [appSheetOpen, setAppSheetOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches)
  useEffect(() => {
    const mql = window.matchMedia(COMPACT_QUERY)
    const update = (event) => setCompact(event.matches)
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [])

  const cartProp =
    cart.count > 0
      ? {
          count: cart.count,
          totalCents: cart.totalCents,
          groups: cart.groups,
          onClear: cart.clear,
          onClearRestaurant: cart.clearRestaurant,
          formatPrice,
        }
      : null

  // Puhelimella header pysyy ylhäällä; osoiterivi piiloutuu alas vieritettäessä
  // ja palaa ylös vieritettäessä (käyttäjän pyyntö 10.12.2026).
  const [topHidden, setTopHidden] = useState(false)
  const [headerHeight, setHeaderHeight] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const showMobileTop = compact && alwaysHome && mobileTop
  const mobileTopRef = useRef(null)
  useAddressSlide(mobileTopRef, showMobileTop && slideAddress)
  useEffect(() => {
    if (!showMobileTop) return undefined
    const header = document.querySelector('.main-header .site-header')
    const measure = () => setHeaderHeight(header ? header.offsetHeight : 0)
    measure()
    let lastY = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 4)
      // Osoiterivi pysyy aina näkyvissä (käyttäjä 11.12.2026: ei katoamista).
      lastY = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', measure)
    }
  }, [showMobileTop])

  const main = compact && homeLook
  const openSearch = () => (compact && onPhoneSearch ? onPhoneSearch() : setSearchOpen(true))

  // Puhelimen osoiterivin haku: sivun oma hakukenttä, jos on, muuten hakuikkuna.
  const focusPageSearch = () => {
    const field = document.querySelector('.search-topbar input')
    if (field && field.offsetParent) field.focus()
    else openSearch()
  }

  if (compact && !alwaysHome) {
    return search ? (
      <Header showAddress flatUntilScroll={flatUntilScroll} search={search} cart={cartProp} />
    ) : (
      <Header />
    )
  }

  return (
    <div className={`page--home main-header${main ? ' page--main' : ''}${isAuthenticated ? '' : ' is-guest'}`} style={{ display: 'contents' }}>
      <Header
        search={search ?? { value: query, onChange: setQuery, placeholder: 'Hae ravintoloita...' }}
        flatUntilScroll={flatUntilScroll}
        showAddress
        hideCart={onCartPage}
        onMenu={() => setMenuOpen(true)}
        actions={
          <>
            {/* Puhelimen pyöreät napit kuten etusivulla (käyttäjä 23.12.2026). */}
            <div className={`hm-actions${main ? ' hm-actions--main' : ''}`}>
              {!main && (
                <button type="button" className="hm-btn" aria-label="Hae" onClick={() => setSearchOpen(true)}>
                  <Search size={19} strokeWidth={2.3} aria-hidden="true" />
                </button>
              )}
              {isAuthenticated ? (
                <Link to="/asetukset" className={`hm-btn ${main ? 'hm-btn--user' : 'hm-btn--avatar'}`} aria-label="Oma tili">
                  {main ? <User size={19} strokeWidth={2.2} aria-hidden="true" /> : customerInitials}
                </Link>
              ) : (
                <Link to="/login" state={{ from: location.pathname + location.search }} className="hm-join">
                  Kirjaudu
                </Link>
              )}
              {!onCartPage && (
                <CartLink className="hm-btn">
                  <CartIcon size={19} />
                  <span className="hm-btn__badge">{cart.count}</span>
                </CartLink>
              )}
            </div>
            <button
              type="button"
              className="home-header-search"
              aria-label="Hae ravintoloita ja ruokia"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </>
        }
        cart={cartProp}
      />

      {showMobileTop && (
        <div
          className={`home-sticky-top main-header__mobile-top${topHidden ? " is-hidden" : ""}${scrolled ? " is-scrolled" : ""}`}
          ref={mobileTopRef}
          style={{ top: headerHeight }}
        >
          <HomeMobileTop onSearch={focusPageSearch} streetOnly={main} />
        </div>
      )}

      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}

      {menuOpen && <MobileMenu side={main ? 'right' : 'left'} onClose={() => setMenuOpen(false)} onOpenApp={() => setAppSheetOpen(true)} onOpenSearch={openSearch} />}

      {appSheetOpen && (
        <BottomSheet compact onClose={() => setAppSheetOpen(false)} labelledBy="app-sheet-title">
          {(close) => (
            <div className="app-sheet">
              <Smartphone className="app-sheet__icon" size={28} strokeWidth={1.8} aria-hidden="true" />
              <h2 id="app-sheet-title">Sovellus on vielä uunissa</h2>
              <p>Bidrop-sovellus tulee pian App Storeen ja Google Playhin. Siihen asti tilaat kätevästi täältä.</p>
              <button type="button" className="app-sheet__ok" onClick={close}>
                Selvä
              </button>
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  )
}
