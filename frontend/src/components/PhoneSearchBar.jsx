import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import './PhoneSearchBar.css'

// Puhelimen pääsivun hakupalkki kategorioiden tilalla (käyttäjän mallikuva 31.12.2026).
// Palkki avaa haun (PhoneSearch), jossa on myös kategorialista; oikean reunan kuvake suodattimet (BrowseSheet), jos onFilter on annettu.
// value: haettu sana näkyy kentässä hakutulossivulla.
// Palkki jää ylälaitaan vieritettäessä (käyttäjä 1.1.2027: vain hakukenttä jää ylös).
export default function PhoneSearchBar({ onSearch, onFilter, value = '' }) {
  const stickRef = useRef(null)
  const [stuck, setStuck] = useState(false)

  // Kiinnittynyt, kun yläreuna on ruudun laidassa: alareunaan ohut viiva.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top <= 0),
      { rootMargin: '-1px 0px 0px 0px', threshold: [1] },
    )
    observer.observe(stickRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={stickRef} className={`phone-search-stick${stuck ? ' is-stuck' : ''}`}>
    <div className="phone-search-bar">
      <button type="button" className="phone-search-bar__open" aria-haspopup="dialog" onClick={onSearch}>
        <Search size={19} strokeWidth={2} aria-hidden="true" />
        <span className={value ? 'is-value' : undefined}>{value || 'Hae ravintoloita ja ruokia'}</span>
      </button>
      {onFilter && <button type="button" className="phone-search-bar__filter" aria-label="Suodata ravintoloita" aria-haspopup="dialog" onClick={onFilter}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 7.5h11M19 7.5h3M2 16.5h3M11 16.5h11" />
          <circle cx="16" cy="7.5" r="3" />
          <circle cx="8" cy="16.5" r="3" />
        </svg>
      </button>}
    </div>
    </div>
  )
}
