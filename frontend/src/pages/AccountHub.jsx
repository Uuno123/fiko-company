import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import SettingsLayout from '../components/SettingsLayout.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { formatDisplayAddress } from '../lib/format.js'
import './Settings.css'
import './AccountHub.css'

// Mobiilin tilisivu samalla ilmeellä kuin kassa (29.12.2026): tervehdys punaisella
// pisteellä ja rivit ohuin viivoin ja nuolin. Alasivuilta palataan tänne ruksista.
// Työpöydällä /asetukset ohjautuu suoraan Omiin tietoihin (Settings.jsx).
const LINKS = [
  { to: '/asetukset/tiedot', label: 'Omat tiedot' },
  { to: '/omat-tilaukset', label: 'Tilaukset' },
  { to: '/asetukset/maksutavat', label: 'Maksutavat' },
  { to: '/asetukset/ilmoitukset', label: 'Ilmoitukset' },
  { to: '/asetukset/salasana', label: 'Salasana' },
  { to: '/asetukset/asiakaspalvelu', label: 'Asiakaspalvelu' },
]

function AccountHub() {
  const { customer, signOut } = useAuth()
  const navigate = useNavigate()
  const firstName = customer?.name?.trim().split(/\s+/)[0]
  const address = customer?.address ? formatDisplayAddress(customer.address) : null

  async function handleSignOut() {
    await signOut()
    navigate('/ravintolat')
  }

  return (
    <SettingsLayout title="Tili" variant="hub">
      <div className="hub-hello">
        <h2>
          Hei{firstName ? ` ${firstName}` : ''}
          <i aria-hidden="true">.</i>
        </h2>
        {customer?.email && <p>{customer.email}</p>}
        {address && <p>{address}</p>}
      </div>

      <ul className="hub-list">
        {LINKS.map(({ to, label }) => (
          <li key={label}>
            <Link to={to} className="hub-link">
              {label}
              <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>

      <button type="button" className="hub-signout" onClick={handleSignOut}>
        Kirjaudu ulos
      </button>
    </SettingsLayout>
  )
}

export default AccountHub
