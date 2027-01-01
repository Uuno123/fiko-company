import { Heart, Tag } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { HOME_QUICK_FILTERS } from '../lib/homeQuickFilters.js'
import './HomeFilterChips.css'

// Puhelimen pääsivun suodatinnapit kategorioiden alla (käyttäjän mallikuva 1.1.2027):
// pyöreä nappi avaa kaikki suodattimet (BrowseSheet), muut suodattavat etusivun heti.
// Suosikit on kirjautumattomalla harmaa ja vie kirjautumaan.
// foods: näytetäänkö ruokakategoriat tekstipillereinä.
export default function HomeFilterChips({ active, foods = true, pickup, signedIn, onFilter, onSelect }) {
  const navigate = useNavigate()
  const filters = HOME_QUICK_FILTERS.filter((f) => !(pickup && f.deliveryOnly) && (foods || !f.food))

  return (
    <div className="home-chips" role="group" aria-label="Suodata ravintoloita">
      <button type="button" className="home-chips__chip home-chips__chip--round" aria-label="Kaikki suodattimet" aria-haspopup="dialog" onClick={onFilter}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 7.5h11M19 7.5h3M2 16.5h3M11 16.5h11" />
          <circle cx="16" cy="7.5" r="3" />
          <circle cx="8" cy="16.5" r="3" />
        </svg>
      </button>
      {filters.map((f) => {
        const locked = f.signedInOnly && !signedIn
        return (
          <button
            key={f.id}
            type="button"
            className={`home-chips__chip${active === f.id ? ' is-active' : ''}${locked ? ' is-locked' : ''}`}
            aria-pressed={locked ? undefined : active === f.id}
            aria-label={locked ? `${f.label}, kirjaudu ensin` : undefined}
            onClick={() => (locked ? navigate('/login', { state: { from: '/ravintolat' } }) : onSelect(f.id))}
          >
            {f.id === 'deals' && (
              <span className="home-chips__tag" aria-hidden="true">
                <Tag size={12} strokeWidth={2.2} fill="currentColor" />
              </span>
            )}
            {f.id === 'favorites' && <Heart size={15} strokeWidth={2.2} fill="currentColor" aria-hidden="true" />}
            {f.label}
          </button>
        )
      })}
    </div>
  )
}
