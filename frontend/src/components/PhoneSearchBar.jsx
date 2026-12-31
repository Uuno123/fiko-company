import { Search } from 'lucide-react'
import './PhoneSearchBar.css'

// Puhelimen pääsivun hakupalkki kategorioiden tilalla (käyttäjän mallikuva 31.12.2026).
// Palkki avaa haun (PhoneSearch), jossa on myös kategorialista; oikean reunan kuvake suodattimet (BrowseSheet).
export default function PhoneSearchBar({ onSearch, onFilter }) {
  return (
    <div className="phone-search-bar">
      <button type="button" className="phone-search-bar__open" aria-haspopup="dialog" onClick={onSearch}>
        <Search size={22} strokeWidth={2} aria-hidden="true" />
        <span>Hae ravintoloita ja ruokia</span>
      </button>
      <button type="button" className="phone-search-bar__filter" aria-label="Suodata ravintoloita" aria-haspopup="dialog" onClick={onFilter}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 7.5h11M19 7.5h3M2 16.5h3M11 16.5h11" />
          <circle cx="16" cy="7.5" r="3" />
          <circle cx="8" cy="16.5" r="3" />
        </svg>
      </button>
    </div>
  )
}
