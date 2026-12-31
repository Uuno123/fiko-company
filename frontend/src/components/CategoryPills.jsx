import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { useScrolledPast } from '../lib/useScrolledPast.js'

// Puhelimen kategoriapillerit, jotka kiinnittyvät logorivin alle, kun sivun
// omat kategoriakuvakkeet (watchRef) ovat vierineet pois (käyttäjä 25.12.2026).
// Etusivulla, tyhjässä korissa ja kategorian listalla (29.12.2026), jossa active
// on avoinna oleva kategoria. Tyylit Home.css (.home-pills); 56 = logorivin
// korkeus, sama kuin tyylien top.
export default function CategoryPills({ watchRef, active }) {
  const visible = useScrolledPast(watchRef)
  const navRef = useRef(null)

  // Avoinna oleva kategoria keskelle, jos se ei muuten näy kokonaan.
  useEffect(() => {
    const nav = navRef.current
    const pill = nav?.querySelector('[aria-current]')
    if (!pill) return
    const fits = pill.offsetLeft + pill.offsetWidth <= nav.clientWidth - 16
    nav.scrollLeft = fits ? 0 : pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2
  }, [active, visible])

  return (
    <nav ref={navRef} className={`home-pills${visible ? ' is-visible' : ''}`} aria-label="Kategoriat, pikavalinta">
      {FLAT_CATEGORY_TILES.map((tile) => (
        <Link key={tile.label} to={tile.href} className="home-pills__pill" aria-current={tile.label === active ? 'page' : undefined}>
          <img src={tile.icon} alt="" aria-hidden="true" />
          {tile.label}
        </Link>
      ))}
    </nav>
  )
}
