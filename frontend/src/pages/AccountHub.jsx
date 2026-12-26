import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SettingsLayout from '../components/SettingsLayout.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { formatDisplayAddress } from '../lib/format.js'
import './Settings.css'
import './AccountHub.css'

// Mobiilin tilisivu. Sama ilme kuin sivuvalikossa (MobileMenu, käyttäjä
// 26.12.2026): iso tervehdys punaisella pisteellä ja isot tekstilinkit ilman
// ikoneita, kuvauksia ja viivoja. Alasivuilta palataan tänne yläpalkin nuolella.
// Työpöydällä /asetukset ohjautuu suoraan Omiin tietoihin (Settings.jsx).
const LINKS = [
  { to: '/asetukset/tiedot', label: 'Omat tiedot' },
  { to: '/omat-tilaukset', label: 'Tilaukset' },
  { to: '/asetukset/maksutavat', label: 'Maksutavat' },
  { to: '/asetukset/ilmoitukset', label: 'Ilmoitukset' },
  { to: '/asetukset/salasana', label: 'Salasana' },
  { href: 'mailto:tuki@bidrop.fi', label: 'Ota yhteyttä' },
]

function AccountHub() {
  const { customer, signOut } = useAuth()
  const navigate = useNavigate()
  // Virheilmoitus ei ole vielä käytössä: painallus vaihtaa tekstin hetkeksi.
  const [soon, setSoon] = useState(false)
  const firstName = customer?.name?.trim().split(/\s+/)[0]
  const address = customer?.address ? formatDisplayAddress(customer.address) : null

  useEffect(() => {
    if (!soon) return undefined
    const timer = setTimeout(() => setSoon(false), 2500)
    return () => clearTimeout(timer)
  }, [soon])

  async function handleSignOut() {
    await signOut()
    navigate('/ravintolat')
  }

  return (
    <SettingsLayout title="Tili" variant="hub">
      <Link to="/asetukset/tiedot" className="hub-hello">
        <strong>
          Hei{firstName ? ` ${firstName}` : ''}
          <i>.</i>
        </strong>
        {customer?.email && <span>{customer.email}</span>}
        {address && <span>{address}</span>}
      </Link>

      <ul className="hub-list">
        {LINKS.map(({ to, href, label }) => (
          <li key={label}>
            {to ? (
              <Link to={to} className="hub-link">
                {label}
              </Link>
            ) : (
              <a href={href} className="hub-link">
                {label}
              </a>
            )}
          </li>
        ))}
      </ul>

      <button type="button" className="hub-problem" onClick={() => setSoon(true)}>
        <span aria-live="polite">{soon ? 'Tulossa pian' : 'Virheen sattuessa'}</span>
      </button>

      <button type="button" className="hub-signout" onClick={handleSignOut}>
        Kirjaudu ulos
      </button>
    </SettingsLayout>
  )
}

export default AccountHub
