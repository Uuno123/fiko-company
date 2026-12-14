import { Link } from 'react-router-dom'
import { usePartnerAuth } from '../lib/PartnerAuthContext.jsx'
import DelivoLogo from './DelivoLogo.jsx'
import './PartnerHeader.css'

// Kumppanin kirjautumis- ja kojelautasivujen yläpalkki. Kumppani- ja
// kuljettajasivut poistettu 14.12.2026 (käyttäjä ei hyväksynyt niitä), joten
// palkissa on vain logo ja kirjautuminen.
function PersonIcon() {
  return (
    <svg className="partner-header__link-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function PartnerHeader() {
  const { isOwner, signOut } = usePartnerAuth()

  return (
    <header className="partner-header">
      <div className="partner-header__inner">
        <Link to="/" className="partner-header__brand">
          <span className="partner-header__logo">
            <DelivoLogo />
          </span>
          <span className="partner-header__sublabel">Kumppanit</span>
        </Link>

        <div className="partner-header__actions">
          {isOwner ? (
            <>
              <Link to="/kumppani/dashboard" className="partner-header__ghost-btn">
                Kojelauta
              </Link>
              <button type="button" className="partner-header__pill-btn" onClick={() => signOut()}>
                Kirjaudu ulos
              </button>
            </>
          ) : (
            <Link to="/kumppani/kirjaudu" className="partner-header__ghost-btn">
              <PersonIcon />
              Kirjaudu
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

export default PartnerHeader
