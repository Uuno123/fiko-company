import { ArrowLeft, Minus, Plus, Trash2, Truck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import CartIcon from './CartIcon.jsx'
import DelivoLogo from './DelivoLogo.jsx'
import AccountMenu from './AccountMenu.jsx'
import MobileMenu from './MobileMenu.jsx'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import SearchSuggest from './SearchSuggest.jsx'
import SearchDialog from './SearchDialog.jsx'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { supabase } from '../lib/supabaseClient.js'
import { formatDisplayAddress } from '../lib/format.js'
import './Header.css'
import { restaurantThumb } from '../lib/brandLogos.js'
import { DELIVERY_PRICE_FROM } from '../lib/delivery.js'
import { useCart } from '../lib/CartContext.jsx'

// showAddress: toimitusosoite logon vieressä (selaussivut). Osoiteikkuna itse
// on AddressGatessa, jotta sama ikkuna aukeaa myös ensikäynnillä.
// flatUntilScroll: ei varjoa ennen kuin sivua vieritetään (hakutulokset).
// cartAlways: ostoskorinappi näkyy myös tyhjänä (vie ostoskorisivulle).
// onMenu: hamburger logon vasemmalla puolella puhelimella (etusivu 8.11.2026).
// orderMode + onOrderModeChange: Toimitus/Nouto-valinta työpöydän hakukentässä (etusivu, 23.12.2026).
// title: sivun nimi nuolen vieressä (ravintolasivu); tyhjä teksti = piilossa.
function Header({ search, title, showAddress, cart, variant, back, actions, hideAccount, flatUntilScroll, cartAlways, hideCart, onMenu, orderMode, onOrderModeChange }) {
  // Määrän muutos ja yksittäisen tuotteen poisto paneelissa (käyttäjä 23.12.2026).
  const { setQuantity } = useCart()
  const location = useLocation()
  const navigate = useNavigate()
  const deliveryAddress = useDeliveryAddress()
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuSearchOpen, setMenuSearchOpen] = useState(false)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [cartBumped, setCartBumped] = useState(false)
  const [cartRestaurantImages, setCartRestaurantImages] = useState({})
  const searchInputRef = useRef(null)
  const headerRef = useRef(null)
  const cartRef = useRef(null)
  const prevCartCount = useRef(cart?.count ?? 0)

  useEffect(() => {
    const missingIds = (cart?.groups ?? [])
      .map((g) => g.restaurantId)
      .filter((id) => !(id in cartRestaurantImages))
    if (missingIds.length === 0) return undefined

    let cancelled = false
    supabase
      .from('restaurants')
      .select('id, image_url')
      .in('id', missingIds)
      .then(({ data }) => {
        if (cancelled || !data) return
        setCartRestaurantImages((current) => {
          const next = { ...current }
          data.forEach((r) => {
            next[r.id] = r.image_url ?? null
          })
          missingIds.forEach((id) => {
            if (!(id in next)) next[id] = null
          })
          return next
        })
      })
    return () => {
      cancelled = true
    }
  }, [cart?.groups, cartRestaurantImages])

  useEffect(() => {
    const current = cart?.count ?? 0
    if (current > prevCartCount.current) {
      setCartBumped(true)
      const timer = setTimeout(() => setCartBumped(false), 400)
      prevCartCount.current = current
      return () => clearTimeout(timer)
    }
    prevCartCount.current = current
    return undefined
  }, [cart?.count])

  useEffect(() => {
    if (variant !== 'overlay' && !flatUntilScroll) return undefined

    // Kuvan päällä läpinäkyvä header vaihtuu vasta 40 px kohdalla; varjo
    // ilmestyy heti kun sivu liikkuu.
    const threshold = variant === 'overlay' ? 40 : 4
    function handleScroll() {
      setIsScrolled(window.scrollY > threshold)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [variant, flatUntilScroll])

  const isTransparent = variant === 'overlay' && !isScrolled

  useEffect(() => {
    if (!isCartOpen) return undefined

    function handleClickOutside(e) {
      if (cartRef.current && !cartRef.current.contains(e.target)) setIsCartOpen(false)
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setIsCartOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isCartOpen])

  function closeSearch() {
    search?.onChange('')
    searchInputRef.current?.focus()
  }

  const accountMenuVariant = isTransparent || variant === 'dark' ? 'overlay' : undefined

  const showSuggestions = Boolean(isSearchFocused && search?.value?.trim())

  // Hakutulokset (SearchSuggest.css) avautuvat headerin alle. Paneelin yläreuna
  // seuraa headerin todellista korkeutta, ei oletettua --site-header-height-arvoa:
  // kapealla näytöllä header voi olla korkeampi, ja paneeli peitti sen alaosan.
  // Arvo asetetaan juureen, jotta myös headerin alle kiinnittyvä etusivun
  // kategoriapalkki (CategoryBar.css) näkee sen.
  useEffect(() => {
    const header = headerRef.current
    if (!header || typeof ResizeObserver === 'undefined') return undefined
    const root = document.documentElement
    const update = () => root.style.setProperty('--site-header-actual-height', `${header.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(header)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--site-header-actual-height')
    }
  }, [])

  return (
    <header
      ref={headerRef}
      className={`site-header${variant === 'overlay' ? ' site-header--overlay' : ''}${
        variant === 'dark' ? ' site-header--dark' : ''
      }${isTransparent ? ' site-header--transparent' : ''}${isSearchFocused ? ' site-header--searching' : ''}${
        flatUntilScroll ? ' site-header--scroll-shadow' : ''
      }${flatUntilScroll && !isScrolled ? ' site-header--flat' : ''}`}
    >
      <div className="site-header__inner">
        <div className="site-header__left">
          {/* Hampurilainen kaikilla sivuilla, joilla on logo (käyttäjän pyyntö
              11.11.2026). Etusivu avaa oman valikkonsa (onMenu), muilla sivuilla
              header avaa saman sivuvalikon itse. Ei sivuilla, joilla logon
              tilalla on takaisin-nuoli. */}
          {!back && (
            <button
              type="button"
              className="site-header__menu-btn"
              aria-label="Avaa valikko"
              onClick={onMenu ?? (() => setMenuOpen(true))}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M23 4H1v3h22V4Zm0 7H1v3h22v-3ZM1 18h22v3H1v-3Z" fill="currentColor" />
              </svg>
            </button>
          )}
          {/* back: takaisin-nuoli logon tilalla (ravintolasivu, käyttäjän pyyntö).
              Nuoli palaa edelliselle sivulle - paitsi jos sivu avattiin suoraan
              linkistä, jolloin historiassa ei ole Bidropin sivua ja navigate(-1)
              veisi pois sivustolta; silloin etusivulle. React Router pitää
              historian indeksin history.state.idx:ssä. */}
          {back ? (
            <button
              type="button"
              className="site-header__back"
              aria-label="Takaisin"
              onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/ravintolat'))}
            >
              {/* Sama nuoli kuin ruokalistan haussa (käyttäjä 23.12.2026). */}
              <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <Link to="/ravintolat" className="site-header__logo" aria-label="Bidrop etusivulle">
              <DelivoLogo />
            </Link>
          )}
          {title !== undefined && (
            <span className={`site-header__title${title ? ' is-visible' : ''}`} aria-hidden="true">
              {title}
            </span>
          )}

          {showAddress && (
            <div className="city-select">
              <button
                type="button"
                className="city-select__trigger"
                aria-haspopup="dialog"
                aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
                onClick={openAddressPicker}
              >
                {/* Kuten puhelimen etusivulla (käyttäjän pyyntö 29.10.2026): ei
                    ikonia, pieni harmaa otsikko ja osoite nuolen kanssa. */}
                <span className="city-select__label">Tuodaan heti</span>
                <span className="city-select__row">
                  {/* Pieni oranssi neula kuten puhelimen etusivulla (29.10.2026). */}
                  <svg className="city-select__pin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="2.4" />
                  </svg>
                  <span className="city-select__value">{deliveryAddress?.label ?? 'Lisää toimitusosoite'}</span>
                  <svg className="city-select__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="m6 8 4 4 4-4"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </div>
          )}
          {showAddress && (
            <div className="header-desk-tools">
              {/* Osoite pillerinä logon vieressä (käyttäjän pyyntö 6.11.2026) (käyttäjän mallikuva 6.11.2026). */}
              <button
                type="button"
                className="header-address-pill"
                aria-haspopup="dialog"
                aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
                onClick={openAddressPicker}
              >
                {/* Hienompi osoite (käyttäjän pyyntö 7.11.2026): neula pyöreässä
                    vaaleassa merkissä, pieni otsikko ja lihava osoite kahdella rivillä. */}
                <span className="header-address-pill__icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.3 7.3 11.9a1 1 0 0 0 1.4 0C13.4 21.3 20 15.4 20 10a8 8 0 0 0-8-8Z"
                      fill="currentColor"
                    />
                    <circle cx="12" cy="10" r="3" fill="#fff" />
                  </svg>
                </span>
                <span className="header-address-pill__text">
                  {/* Sama sanoitus kuin puhelimella (käyttäjän pyyntö 18.11.2026). */}
                  <span className="header-address-pill__label">Tuodaan heti</span>
                  <span className="header-address-pill__value">
                    {deliveryAddress
                      ? // Työpöydällä katu ja kaupunki ilman postinumeroa, esim. "Metsurintie 27 A 7, Kuopio"
                        // (käyttäjän pyyntö 6.12.2026); postinumeron kanssa ei mahtunut hakukentän viereen.
                        formatDisplayAddress(deliveryAddress.full)?.replace(/,?\s*\d{5}\s+/, ', ') || deliveryAddress.label
                      : 'Lisää toimitusosoite'}
                  </span>
                </span>
                <svg className="header-address-pill__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {search && (
          <div className="site-header__center">
            <div className={`search-field-bar${showAddress ? " search-field-bar--combo" : ""}`} onClick={() => searchInputRef.current?.focus()}>
              {/* Uusi header (käyttäjä 23.12.2026, Uber-tyyli): osoite ja haku
                  samassa isossa kentässä keskellä. Vain työpöydällä (Header.css). */}
              {showAddress && onOrderModeChange && (
                <span className="hdr-combo__mode" role="radiogroup" aria-label="Tilaustapa" onClick={(e) => e.stopPropagation()}>
                  {[
                    ["delivery", "Toimitus"],
                    ["pickup", "Nouto"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={orderMode === value}
                      className={`hdr-combo__mode-opt${orderMode === value ? " is-active" : ""}`}
                      onClick={() => onOrderModeChange(value)}
                    >
                      {label}
                    </button>
                  ))}
                </span>
              )}
              {showAddress && (
                <>
                  <button
                    type="button"
                    className="hdr-combo__addr"
                    aria-haspopup="dialog"
                    aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : "Lisää toimitusosoite"}
                    onClick={(e) => {
                      e.stopPropagation()
                      openAddressPicker()
                    }}
                  >
                    <svg className="hdr-combo__pin" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.3 7.3 11.9a1 1 0 0 0 1.4 0C13.4 21.3 20 15.4 20 10a8 8 0 0 0-8-8Z" fill="currentColor" />
                      <circle cx="12" cy="10" r="3" fill="#fff" />
                    </svg>
                    <span className="hdr-combo__value">
                      {deliveryAddress
                        ? formatDisplayAddress(deliveryAddress.full)?.replace(/,?\s*\d{5}\s+/, ", ") || deliveryAddress.label
                        : "Lisää osoite"}
                    </span>
                    <svg className="hdr-combo__chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                      <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <span className="hdr-combo__divider" aria-hidden="true" />
                </>
              )}
              <svg className="search-field-bar__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" />
                <path d="m17 17-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                aria-label="Hae Bidropista"
                placeholder={search.placeholder ?? 'Hae Bidropista...'}
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    searchInputRef.current?.blur()
                    return
                  }
                  if (e.key === 'Enter' && search.value.trim()) {
                    searchInputRef.current?.blur()
                    setIsSearchFocused(false)
                    search.onSubmit?.(search.value)
                    navigate(`/haku?q=${encodeURIComponent(search.value.trim())}`)
                  }
                }}
              />
              {search.value && (
                <button
                  type="button"
                  className="search-field-bar__clear"
                  aria-label="Tyhjennä haku"
                  onClick={closeSearch}
                >
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>

            {showSuggestions && (
              // Tuloksia klikkaaminen ei sulje hakua (käyttäjän pyyntö 8.12.2026):
              // mousedown ei vie fokusta hakukentästä, joten näkymä pysyy auki.
              // Linkit ja napit toimivat silti normaalisti.
              <div className="search-suggest-hold" onMouseDown={(e) => e.preventDefault()}>
                <SearchSuggest
                  query={search.value}
                  variant="dropdown"
                  onNavigate={() => {
                    searchInputRef.current?.blur()
                    setIsSearchFocused(false)
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div className="site-header__right">
          {/* Käynnissä olevan tilauksen kellonappi tulee tähän (ActiveOrderBubble). */}
          <div id="header-order-slot" className="header-order-slot" />
          {/* Tyhjä kori: työpöydällä aina pillerinä (sama header kaikilla sivuilla,
              6.11.2026), puhelimella vain kun cartAlways (Header.css). */}
          {!hideCart && !(cart && cart.count > 0) && (
            <div className={`cart-menu cart-menu--empty${cartAlways ? ' is-always' : ''}`}>
              <Link to="/ostoskori" className="cart-menu__trigger" aria-label="Ostoskori">
                <CartIcon />
              </Link>
            </div>
          )}
          {!hideCart && cart && cart.count > 0 && (
            <div className="cart-menu" ref={cartRef}>
              <button
                type="button"
                className={`cart-menu__trigger${cartBumped ? ' cart-menu__trigger--bump' : ''}`}
                aria-haspopup="true"
                aria-expanded={isCartOpen}
                onClick={() => setIsCartOpen((open) => !open)}
              >
                {/* Bidropin oma kori-ikoni (CartIcon, 30.10.2026). */}
                <CartIcon />
                <span className="cart-menu__badge">{cart.count}</span>
                <span className="cart-menu__count">{cart.count}</span>
              </button>

              {isCartOpen && (
                <>
                  <div className="cart-drawer-backdrop" onClick={() => setIsCartOpen(false)} />
                  <aside className="cart-drawer cart-drawer--v2" role="dialog" aria-label="Ostoskori">
                    {/* Uusi ilme (käyttäjä 23.12.2026): ei korttilaatikkoa, Bidropin
                        otsikkotyyli, kuljettajarivi ja yksi kassanappi summalla. */}
                    <div className="cart-drawer__header">
                      <span className="cart-drawer__heading">
                        <span className="cart-drawer__title">Ostoskorisi</span>
                        <span className="cart-drawer__count">
                          {cart.count} {cart.count === 1 ? 'tuote' : 'tuotetta'}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="cart-drawer__close"
                        aria-label="Sulje ostoskori"
                        onClick={() => setIsCartOpen(false)}
                      >
                        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>

                    <div className="cart-drawer__body">
                      {cart.groups.map((group) => {
                        const itemCount = group.lines.reduce((sum, line) => sum + line.quantity, 0)
                        const groupThumb = restaurantThumb(group.restaurantName, cartRestaurantImages[group.restaurantId])
                        const groupTotalCents = group.lines.reduce(
                          (sum, line) => sum + line.quantity * (line.unitPriceCents ?? line.item.price_cents),
                          0,
                        )

                        return (
                          <div className="cart-drawer-card" key={group.restaurantId}>
                            <div className="cart-drawer-card__header">
                              <div className="cart-drawer-card__identity">
                                <span className="cart-drawer-card__avatar" aria-hidden="true">
                                  {groupThumb ? (
                                    <img
                                      src={groupThumb.src}
                                      alt=""
                                      className={groupThumb.logo ? 'brand-thumb-logo' : undefined}
                                      style={groupThumb.style}
                                    />
                                  ) : (
                                    group.restaurantName?.trim().charAt(0).toUpperCase() || '?'
                                  )}
                                </span>
                                <div className="cart-drawer-card__titles">
                                  <span className="cart-drawer-card__name">{group.restaurantName}</span>
                                  <span className="cart-drawer-card__meta">
                                    {itemCount} {itemCount === 1 ? 'tuote' : 'tuotetta'}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                className="cart-drawer-card__remove"
                                aria-label={`Tyhjennä ${group.restaurantName} korista`}
                                onClick={() => cart.onClearRestaurant(group.restaurantId)}
                              >
                                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                  <path
                                    d="M5 6h10M8.5 6V4.8a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1V6M6.3 6l.6 9a1 1 0 0 0 1 .95h4.2a1 1 0 0 0 1-.95l.6-9"
                                    stroke="currentColor"
                                    strokeWidth="1.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                            </div>

                            <ul className="cart-drawer-card__items">
                              {group.lines.map((line) => (
                                <li className="cart-drawer-card__item" key={line.item.id + (line.optionsKey ?? '')}>
                                  <div className="cart-drawer-card__item-media">
                                    {line.item.image_url ? (
                                      <img src={line.item.image_url} alt="" />
                                    ) : (
                                      <RestaurantAvatarPlaceholder name={line.item.name} size="thumb" />
                                    )}
                                  </div>
                                  <div className="cart-drawer-card__item-info">
                                    <span className="cart-drawer-card__item-name">{line.item.name}</span>
                                    {line.selectedOptions?.length > 0 && (
                                      <span className="cart-drawer-card__item-options">
                                        {line.selectedOptions.map((o) => o.name).join(', ')}
                                      </span>
                                    )}
                                  </div>
                                  <span className="cart-drawer-card__item-end">
                                    <span className="cart-drawer-card__item-price">
                                      {cart.formatPrice(line.quantity * (line.unitPriceCents ?? line.item.price_cents))}
                                    </span>
                                    <span className="cart-drawer-card__stepper">
                                      <button
                                        type="button"
                                        aria-label={line.quantity === 1 ? `Poista ${line.item.name}` : `Vähennä: ${line.item.name}`}
                                        onClick={() => setQuantity(group.restaurantId, line.item.id, line.quantity - 1, line.optionsKey ?? null)}
                                      >
                                        {line.quantity === 1 ? (
                                          <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                                        ) : (
                                          <Minus size={15} strokeWidth={2.2} aria-hidden="true" />
                                        )}
                                      </button>
                                      <span aria-live="polite">{line.quantity}</span>
                                      <button
                                        type="button"
                                        aria-label={`Lisää: ${line.item.name}`}
                                        onClick={() => setQuantity(group.restaurantId, line.item.id, line.quantity + 1, line.optionsKey ?? null)}
                                      >
                                        <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
                                      </button>
                                    </span>
                                  </span>
                                </li>
                              ))}
                            </ul>

                            <div className="cart-drawer-card__courier">
                              <Truck size={17} strokeWidth={2} aria-hidden="true" />
                              {/* Hinta neuvotellaan (käyttäjä 23.12.2026): kuljettaja ehdottaa,
                                  asiakas hyväksyy tai tekee vastatarjouksen. Tarjoukset vasta maksun jälkeen. */}
                              <span>
                                <strong>Toimitushinnasta sovitaan maksun jälkeen</strong>
                                <small>Kuljettajat tekevät tarjouksia (alk. {DELIVERY_PRICE_FROM.replace('alk. ', '')}). Hyväksy tai tee vastatarjous.</small>
                              </span>
                            </div>

                            <div className="cart-drawer-card__footer">
                              <Link
                                to="/ostoskori"
                                className="cart-drawer-card__checkout"
                                onClick={() => setIsCartOpen(false)}
                              >
                                <span>Siirry kassalle</span>
                                <span>{cart.formatPrice(groupTotalCents)}</span>
                              </Link>
                              <Link
                                to={`/ravintola/${group.restaurantId}`}
                                className="cart-drawer-card__add"
                                onClick={() => setIsCartOpen(false)}
                              >
                                Lisää tuotteita
                              </Link>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <div className="cart-drawer__footer">
                      {cart.groups.length > 1 && (
                        <div className="cart-drawer__total">
                          <span>Yhteensä</span>
                          <span>{cart.formatPrice(cart.totalCents)}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        className="cart-drawer__clear"
                        onClick={() => {
                          cart.onClear()
                          setIsCartOpen(false)
                        }}
                      >
                        Tyhjennä koko ostoskori
                      </button>
                    </div>
                  </aside>
                </>
              )}
            </div>
          )}

          {/* actions: sivukohtaiset napit tilivalikon edessä (ravintolasivun sydän
              ja haku). hideAccount piilottaa tilivalikon - ravintolasivu tekee sen
              kapealla näytöllä, jossa tilaa on vain napeille (käyttäjän pyyntö). */}
          {actions}
          {!hideAccount && <AccountMenu currentPath={location.pathname} variant={accountMenuVariant} />}
        </div>
      </div>
      {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} onOpenSearch={() => setMenuSearchOpen(true)} />}
      {menuSearchOpen && <SearchDialog onClose={() => setMenuSearchOpen(false)} />}
    </header>
  )
}

export default Header
