import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  UtensilsCrossed,
  WifiOff,
} from 'lucide-react'
import { usePartnerAuth } from '../lib/PartnerAuthContext.jsx'
import { useDashboardApi } from './api.js'
import { DashboardContext } from './context.js'
import {
  isAudioUnlocked,
  playChime,
  unlockAudio,
  useDeviceSettings,
  useOnline,
  useOrderAlarm,
  useOrders,
  useWakeLock,
} from './hooks.js'
import StoreStatus, { useStoreStatus } from './StoreStatus.jsx'
import { EmptyState, ToastProvider, useToast } from './ui.jsx'
import { storageGet, storageSet } from './utils.js'
import OrdersView from './views/OrdersView.jsx'
import HistoryView from './views/HistoryView.jsx'
import MenuView from './views/MenuView.jsx'
import AvailabilityView from './views/AvailabilityView.jsx'
import ReviewsView from './views/ReviewsView.jsx'
import StatsView from './views/StatsView.jsx'
import FinanceView from './views/FinanceView.jsx'
import SettingsView from './views/SettingsView.jsx'
import SupportView from './views/SupportView.jsx'
import MarketingView from './views/MarketingView.jsx'
import {
  BurgerIcon,
  CaretIcon,
  CloseIcon,
  MenuIcon,
  OrdersIcon,
  ReportsIcon,
  ReviewsIcon,
  MarketingIcon,
  SettingsIcon,
  SignOutIcon,
  SoundOffIcon,
  SoundOnIcon,
} from './NavIcons.jsx'
import './dashboard.css'
import './dashboard-v3.css'

// Uusi runko (käyttäjän valinnat 12.12.2026): tilaukset etusivuna, viisi
// sivua yläpalkissa, tumma keittiöteema. Jokaisella sivulla omat alasivut:
// historia tilauksissa, saatavuus ruokalistassa, talous raporteissa ja tuki
// asetuksissa. Koti ja Markkinointi poistuivat.
const NAV = [
  {
    path: '',
    label: 'Tilaukset',
    icon: OrdersIcon,
    showPending: true,
    sub: [
      { path: '', label: 'Käynnissä' },
      { path: 'historia', label: 'Historia' },
    ],
  },
  {
    path: 'ruokalista',
    label: 'Ruokalista',
    icon: MenuIcon,
    sub: [
      { path: 'ruokalista', label: 'Tuotteet' },
      { path: 'saatavuus', label: 'Saatavuus' },
    ],
  },
  {
    path: 'raportit',
    label: 'Raportit',
    icon: ReportsIcon,
    sub: [
      { path: 'raportit', label: 'Myynti' },
      { path: 'talous', label: 'Talous' },
    ],
  },
  { path: 'markkinointi', label: 'Markkinointi', icon: MarketingIcon },
  { path: 'arviot', label: 'Arviot', icon: ReviewsIcon },
  {
    path: 'asetukset',
    label: 'Asetukset',
    icon: SettingsIcon,
    sub: [
      { path: 'asetukset', label: 'Asetukset' },
      { path: 'tuki', label: 'Tuki' },
    ],
  },
]

// Sivu, jolle polun ensimmäinen osa kuuluu ('' = tilaukset).
function sectionFor(segment) {
  return NAV.find((item) => item.path === segment || item.sub?.some((sub) => sub.path === segment)) ?? NAV[0]
}

function navHref(basePath, path) {
  return path ? `${basePath}/${path}` : basePath
}

function RestaurantAvatar({ restaurant, size = 36 }) {
  return restaurant.image_url ? (
    <img className="pd-avatar" src={restaurant.image_url} alt="" style={{ width: size, height: size }} />
  ) : (
    <span className="pd-avatar pd-avatar--initial" style={{ width: size, height: size }} aria-hidden="true">
      {restaurant.name?.trim()?.[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

function AccountMenu({ restaurant, restaurants, onSelect, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function handleClick(e) {
      if (!ref.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  return (
    <div className="pd-account" ref={ref}>
      <button
        type="button"
        className="pd-account__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <RestaurantAvatar restaurant={restaurant} size={34} />
        <span className="pd-account__name">
          <strong>{restaurant.name}</strong>
          <span>{restaurant.city || restaurant.category}</span>
        </span>
        <CaretIcon />
      </button>
      {open && (
        <div className="pd-menu pd-account__menu" role="menu">
          {restaurants.length > 1 && (
            <>
              <span className="pd-menu__label">Vaihda ravintolaa</span>
              {restaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="menuitem"
                  className={r.id === restaurant.id ? 'is-active' : ''}
                  onClick={() => {
                    onSelect(r.id)
                    setOpen(false)
                  }}
                >
                  <RestaurantAvatar restaurant={r} size={22} /> {r.name}
                </button>
              ))}
              <span className="pd-menu__divider" />
            </>
          )}
          <button type="button" role="menuitem" onClick={onSignOut}>
            <SignOutIcon /> Kirjaudu ulos
          </button>
        </div>
      )}
    </div>
  )
}

function SoundButton({ settings, updateSettings, pendingCount }) {
  const [unlocked, setUnlocked] = useState(isAudioUnlocked())

  // Ensimmäinen napautus missä tahansa avaa äänet - selain ei salli ääntä ennen sitä.
  useEffect(() => {
    if (unlocked) return undefined
    function handleFirstGesture() {
      setUnlocked(unlockAudio())
    }
    document.addEventListener('pointerdown', handleFirstGesture)
    return () => document.removeEventListener('pointerdown', handleFirstGesture)
  }, [unlocked])

  const on = settings.sound
  return (
    <button
      type="button"
      className={`pd-topbar__icon${on ? '' : ' is-muted'}${pendingCount > 0 && on ? ' is-ringing' : ''}`}
      aria-label={on ? 'Mykistä uusien tilausten äänimerkki' : 'Ota uusien tilausten äänimerkki käyttöön'}
      title={on ? (unlocked ? 'Äänimerkit päällä' : 'Napauta kerran ottaaksesi äänet käyttöön') : 'Äänimerkit pois'}
      onClick={() => {
        const next = !on
        updateSettings({ sound: next })
        if (next) {
          setUnlocked(unlockAudio())
          playChime(settings.volume)
        }
      }}
    >
      {on ? <SoundOnIcon /> : <SoundOffIcon />}
      {on && !unlocked && <span className="pd-topbar__hint-dot" aria-hidden="true" />}
    </button>
  )
}

function Shell({ basePath, restaurants, signOut, refreshRestaurants }) {
  const api = useDashboardApi()
  const toast = useToast()
  const [activeId, setActiveId] = useState(() => storageGet('pd-active-restaurant', null))
  const [overrides, setOverrides] = useState({})
  const [settings, updateSettings] = useDeviceSettings()
  const online = useOnline()

  const baseRestaurant = restaurants.find((r) => r.id === activeId) ?? restaurants[0]
  const restaurant = useMemo(
    () => ({ ...baseRestaurant, ...(overrides[baseRestaurant.id] ?? {}) }),
    [baseRestaurant, overrides],
  )

  const patchRestaurant = useCallback(
    async (fields) => {
      try {
        await api.updateRestaurant(baseRestaurant.id, fields)
        setOverrides((prev) => ({ ...prev, [baseRestaurant.id]: { ...prev[baseRestaurant.id], ...fields } }))
        refreshRestaurants?.()
        return null
      } catch (error) {
        console.error('Ravintolan päivitys epäonnistui', error)
        return error
      }
    },
    [api, baseRestaurant.id, refreshRestaurants],
  )

  const ordersState = useOrders(restaurant.id)
  const pendingCount = ordersState.orders.filter((o) => o.status === 'pending').length
  const status = useStoreStatus(restaurant, patchRestaurant)

  useOrderAlarm(pendingCount, { enabled: settings.sound, volume: settings.volume })
  const wakeLockActive = useWakeLock(settings.wakeLock)

  function selectRestaurant(id) {
    setActiveId(id)
    storageSet('pd-active-restaurant', id)
  }

  const contextValue = {
    basePath,
    restaurant,
    patchRestaurant,
    ordersState,
    pendingCount,
    settings,
    updateSettings,
    wakeLockActive,
    storeStatus: status,
    toast,
  }

  const location = useLocation()
  const relative = location.pathname.startsWith(basePath) ? location.pathname.slice(basePath.length) : ''
  const segment = relative.replace(/^\/+/, '').split('/')[0] ?? ''
  const section = sectionFor(segment)
  // Hampurilaisvalikko (käyttäjän pyyntö 12.12.2026): sivut liukuvat
  // vasemmalta, yläpalkissa valikkonappi ja ravintolan nimi.
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  function renderNavItem(item) {
    const Icon = item.icon
    const active = item === section
    return (
      <NavLink
        key={item.path}
        to={navHref(basePath, item.path)}
        end={item.path === ''}
        className={`pd3-nav__item${active ? ' is-active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        {/* Omat täytetyt kuvakkeet (NavIcons.jsx), ei vakioviivakuvakkeita. */}
        <span className="pd3-nav__icon">
          <Icon />
        </span>
        <span className="pd3-nav__label">{item.label}</span>
        {item.showPending && pendingCount > 0 && <span className="pd3-nav__count">{pendingCount}</span>}
      </NavLink>
    )
  }

  return (
    <DashboardContext.Provider value={contextValue}>
      <div className="pd pd--v3">
        <header className="pd3-topbar">
          <button
            type="button"
            className="pd3-burger"
            aria-label="Avaa valikko"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <BurgerIcon />
            {pendingCount > 0 && <span className="pd3-burger__badge">{pendingCount}</span>}
          </button>
          <AccountMenu restaurant={restaurant} restaurants={restaurants} onSelect={selectRestaurant} onSignOut={signOut} />
          <span className="pd3-topbar__page">{section.label}</span>
          <div className="pd3-topbar__right">
            <SoundButton settings={settings} updateSettings={updateSettings} pendingCount={pendingCount} />
            <StoreStatus status={status} />
          </div>
        </header>

        {menuOpen && <div className="pd3-scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
        <aside className={`pd3-side${menuOpen ? ' is-open' : ''}`} aria-hidden={!menuOpen} inert={!menuOpen}>
          <div className="pd3-side__head">
            <span className="pd3-side__title">Valikko</span>
            <button type="button" className="pd3-burger" aria-label="Sulje valikko" onClick={() => setMenuOpen(false)}>
              <CloseIcon />
            </button>
          </div>
          <nav className="pd3-nav" aria-label="Kojelaudan osiot">
            {NAV.map((item) => renderNavItem(item))}
          </nav>
          <div className="pd3-side__bottom">
            <button type="button" className="pd3-side__signout" onClick={signOut}>
              <SignOutIcon /> Kirjaudu ulos
            </button>
          </div>
        </aside>

        <div className="pd3-main">

        {!online && (
          <div className="pd-offline" role="alert">
            <WifiOff size={18} aria-hidden="true" />
            Ei yhteyttä - uudet tilaukset eivät näy ennen kuin yhteys palaa. Lista päivittyy automaattisesti.
          </div>
        )}

        {section.sub && (
          <nav className="pd3-subnav" aria-label={`${section.label}: alasivut`}>
            {section.sub.map((sub) => (
              <NavLink
                key={sub.path}
                to={navHref(basePath, sub.path)}
                end
                // Oma vertailu: NavLinkin end ei tunnista osoitetta, jossa on kauttaviiva lopussa.
                className={`pd3-subnav__item${sub.path === segment ? ' is-active' : ''}`}
              >
                {sub.label}
              </NavLink>
            ))}
          </nav>
        )}

        <main className={`pd-content pd3-content pd3-content--${segment || 'tilaukset'}`}>
          <Routes>
            <Route index element={<OrdersView />} />
            <Route path="historia" element={<HistoryView />} />
            <Route path="ruokalista" element={<MenuView />} />
            <Route path="saatavuus" element={<AvailabilityView />} />
            <Route path="raportit" element={<StatsView />} />
            <Route path="talous" element={<FinanceView />} />
            <Route path="markkinointi" element={<MarketingView />} />
            <Route path="arviot" element={<ReviewsView />} />
            <Route path="asetukset" element={<SettingsView />} />
            <Route path="tuki" element={<SupportView />} />
            {/* Vanhat osoitteet uusiin sivuihin. */}
            <Route path="tilaukset" element={<Navigate to={basePath} replace />} />
            <Route path="tilastot" element={<Navigate to={`${basePath}/raportit`} replace />} />
            <Route path="*" element={<Navigate to={basePath} replace />} />
          </Routes>
        </main>
        </div>
      </div>
    </DashboardContext.Provider>
  )
}

export default function PartnerDashboard({ basePath = '/kumppani/dashboard' }) {
  const { restaurants, status, signOut, refreshRestaurants } = usePartnerAuth()

  if (status === 'loading') {
    return <div className="pd-loading">Ladataan kojelautaa...</div>
  }

  if (restaurants.length === 0) {
    return (
      <div className="pd-loading">
        <EmptyState
          icon={UtensilsCrossed}
          title="Tähän tiliin ei ole liitetty ravintolaa"
          text="Kirjauduit sisään, mutta tililläsi ei ole ravintolaa. Ota yhteyttä Bidropiin, niin selvitämme asian."
          action={
            <a className="pd-btn pd-btn--secondary" href="mailto:kumppanit@bidrop.fi">
              Ota yhteyttä
            </a>
          }
        />
      </div>
    )
  }

  return (
    <ToastProvider>
      <Shell basePath={basePath} restaurants={restaurants} signOut={signOut} refreshRestaurants={refreshRestaurants} />
    </ToastProvider>
  )
}
