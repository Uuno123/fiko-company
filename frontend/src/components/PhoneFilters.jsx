import { Link } from 'react-router-dom'
import { Settings2 } from 'lucide-react'
import { listPageHref } from '../lib/listPage.js'
import './PhoneFilters.css'

// Pikasuodattimet: hakusivu tunnistaa nämä nimet (lib/quickFilters.js).
const QUICK = [
  ['Tarjoukset', 'Tarjoukset'],
  ['Ilmainen kuljetus', 'Ilmainen toimitus'],
  ['Alle 30 min', 'Alle 30 min'],
  ['Arvio 4,5+', 'Arvio 4,5+'],
]

// Suodata avaa kaikki suodattimet (BrowseSheet), muut suoraan valmiin listan.
export default function PhoneFilters({ onOpen }) {
  return (
    <div className="phone-filters" role="group" aria-label="Suodata ravintoloita">
      <button type="button" className="phone-filters__chip" onClick={onOpen}>
        <Settings2 size={16} strokeWidth={2.2} aria-hidden="true" />
        Suodata
      </button>
      {QUICK.map(([filter, label]) => (
        <Link key={filter} className="phone-filters__chip" to={listPageHref(filter, label)}>
          {label}
        </Link>
      ))}
    </div>
  )
}
