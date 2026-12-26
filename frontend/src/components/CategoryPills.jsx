import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'

// Puhelimen kategoriapillerit, jotka kiinnittyvät logorivin alle, kun sivun
// omat kategoriakuvakkeet (watchRef) ovat vierineet pois (käyttäjä 25.12.2026).
// Etusivulla ja tyhjässä korissa. Tyylit Home.css (.home-pills); 56 = logorivin
// korkeus, sama kuin tyylien top.
export default function CategoryPills({ watchRef }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = watchRef.current
    if (!el) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom <= 56),
      { rootMargin: '-56px 0px 0px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [watchRef])

  return (
    <nav className={`home-pills${visible ? ' is-visible' : ''}`} aria-label="Kategoriat, pikavalinta">
      {FLAT_CATEGORY_TILES.map((tile) => (
        <Link key={tile.label} to={tile.href} className="home-pills__pill">
          <img src={tile.icon} alt="" aria-hidden="true" />
          {tile.label}
        </Link>
      ))}
    </nav>
  )
}
