import { Banknote, Bike, House, LogOut, MessageCircle, Moon, ReceiptText, Settings, Store, Sun, UserCheck, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useDark } from './theme.js'
import './Sidebar.css'

// Ryhmien välissä on ohut viiva, ei otsikoita (käyttäjä 29.12.2026).
const GROUPS = [
  [
    { to: '/', name: 'Etusivu', Icon: House },
    { to: '/tilaukset', name: 'Tilaukset', Icon: ReceiptText, count: 'orders', about: 'käynnissä' },
    { to: '/hakemukset', name: 'Hakemukset', Icon: UserCheck, count: 'approvals', about: 'odottaa' },
    { to: '/asiakaspalvelu', name: 'Asiakaspalvelu', Icon: MessageCircle, count: 'chats', about: 'odottaa vastausta' },
  ],
  [
    { to: '/kuskit', name: 'Kuskit', Icon: Bike },
    { to: '/ravintolat', name: 'Ravintolat', Icon: Store },
    { to: '/asiakkaat', name: 'Asiakkaat', Icon: Users },
  ],
  [{ to: '/raha', name: 'Raha', Icon: Banknote }],
]

// counts: { orders, approvals, chats }. Nollaa ei näytetä.
export default function Sidebar({ counts, onSignOut }) {
  const [dark, toggleDark] = useDark()
  return (
    <aside className="side">
      <div className="side__logo">
        <Logo />
        <span>HQ</span>
      </div>
      <nav aria-label="Päävalikko">
        {GROUPS.map((items) => (
          <ul key={items[0].to}>
            {items.map(({ to, name, Icon, count, about }) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'} className="side__row">
                  <Icon aria-hidden="true" />
                  {name}
                  {counts[count] > 0 && (
                    <span className="side__count" aria-label={`${counts[count]} ${about}`}>
                      {counts[count]}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        ))}
      </nav>
      <div className="side__end">
        <button type="button" className="side__row" onClick={toggleDark}>
          {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          {dark ? 'Vaalea tila' : 'Tumma tila'}
        </button>
        <NavLink to="/asetukset" className="side__row">
          <Settings aria-hidden="true" />
          Asetukset
        </NavLink>
        <button type="button" className="side__row" onClick={onSignOut}>
          <LogOut aria-hidden="true" />
          Kirjaudu ulos
        </button>
      </div>
    </aside>
  )
}
