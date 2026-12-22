import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import './AccountMenu.css'

function PersonIcon() {
  return (
    <svg className="account-menu__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ChevronIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronRightIcon() {
  return (
    <svg className="account-menu__row-chevron" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m8 5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AccountMenu({ currentPath, variant }) {
  const { isAuthenticated, customer, status, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    if (!open) return

    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false)
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  if (status === 'loading') {
    return <div className="site-header__auth" aria-hidden="true" />
  }

  if (!isAuthenticated) {
    return (
      <>
        {/* Desktop/tablet: erilliset Kirjaudu/Rekisteröidy-napit suoraan näkyvissä. */}
        <div className="site-header__auth site-header__auth--wide">
          <Link
            to="/login"
            state={{ from: currentPath }}
            className={`auth-ghost-btn${variant === 'overlay' ? ' auth-ghost-btn--overlay' : ''}`}
          >
            <PersonIcon />
            Kirjaudu
          </Link>
          {/* Rekisteröidy avaa saman kirjautumisikkunan (käyttäjä 22.12.2026). */}
          <Link to="/login" state={{ from: currentPath }} className="auth-pill-btn">
            Rekisteröidy
          </Link>
        </div>

        {/* Mobiili: harmaa pyöreä käyttäjäikoni (kirjautuminen) ja musta
            Liity-pilleri (rekisteröityminen), käyttäjän mallikuva 3.11.2026. */}
        <div className={`auth-login-btn${variant === 'overlay' ? ' auth-login-btn--overlay' : ''}`}>
          <Link to="/login" state={{ from: currentPath }} className="auth-login-btn__text">
            Kirjaudu
          </Link>
          <Link to="/login" state={{ from: currentPath }} className="auth-login-btn__icon" aria-label="Kirjaudu">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20.2C4 16.5 7.6 14 12 14s8 2.5 8 6.2c0 .45-.35.8-.8.8H4.8a.8.8 0 0 1-.8-.8Z" />
            </svg>
          </Link>
          <Link to="/register" state={{ from: currentPath }} className="auth-login-btn__join">
            Liity
          </Link>
        </div>
      </>
    )
  }

  const firstName = customer?.name?.split(' ')[0] || 'Tili'
  const nameParts = customer?.name?.trim().split(/\s+/).filter(Boolean) ?? []
  const initial =
    nameParts.length >= 2
      ? (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase()
      : (nameParts[0]?.[0] || customer?.email?.[0] || '?').toUpperCase()

  return (
    <div className="account-menu" ref={menuRef}>
      {/* Käyttäjäikoni vie suoraan tilinäkymään ilman välivalikkoa (käyttäjän
          pyyntö 7.11.2026). Puhelimella /asetukset on tilisivu, työpöydällä se
          ohjaa Omiin tietoihin; Tilaukset ja Kirjaudu ulos löytyvät sieltä. */}
      <Link
        to="/asetukset"
        className="account-menu__trigger"
        aria-label={`Oma tili: ${firstName}`}
      >
        {/* Puhelimella harmaa pyöreä käyttäjäikoni, työpöydällä nimikirjaimet
            ja nuoli (käyttäjän pyyntö 29.10.2026, AccountMenu.css). */}
        <span className="account-menu__icon-avatar" aria-hidden="true">
          <PersonIcon />
        </span>
        <span className="account-menu__avatar">{initial}</span>
        <ChevronIcon className="account-menu__trigger-chevron" />
      </Link>

      {open && (
        <div className="account-menu__dropdown" role="menu">
          {/* /asetukset: mobiilissa tilisivu, työpöydällä ohjaus Omiin tietoihin. */}
          {/* Ilman profiilikuvaa (käyttäjän pyyntö 31.10.2026): nimi ja "Profiili". */}
          <Link to="/asetukset" className="account-menu__profile-row" onClick={() => setOpen(false)}>
            <div className="account-menu__identity">
              <span className="account-menu__display-name">{customer?.name || 'Tili'}</span>
              <span className="account-menu__email">Profiili</span>
            </div>
            <ChevronRightIcon />
          </Link>

          <div className="account-menu__divider" />

          <Link to="/omat-tilaukset" className="account-menu__item" role="menuitem" onClick={() => setOpen(false)}>
            Tilaukset
          </Link>

          <div className="account-menu__divider" />

          <button
            type="button"
            className="account-menu__item account-menu__item--danger"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              signOut()
            }}
          >
            Kirjaudu ulos
          </button>
        </div>
      )}
    </div>
  )
}

export default AccountMenu
