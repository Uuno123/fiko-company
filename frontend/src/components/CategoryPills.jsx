import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES, ICON_CATEGORY_TILES } from '../lib/flatCategories.js'
import { useHomeClassic } from '../lib/homeTrial.js'

// Puhelimen kategoriapillerit, jotka kiinnittyvät logorivin alle, kun sivun
// omat kategoriakuvakkeet (watchRef) ovat vierineet pois (käyttäjä 25.12.2026).
// Etusivulla, tyhjässä korissa ja kategorian listalla (29.12.2026), jossa active
// on avoinna oleva kategoria. Tyylit Home.css (.home-pills); 56 = logorivin
// korkeus, sama kuin tyylien top.
export default function CategoryPills({ watchRef, active }) {
  const [visible, setVisible] = useState(false)
  const navRef = useRef(null)

  // Avoinna oleva kategoria keskelle, jos se ei muuten näy kokonaan.
  useEffect(() => {
    const nav = navRef.current
    const pill = nav?.querySelector('[aria-current]')
    if (!pill) return
    const fits = pill.offsetLeft + pill.offsetWidth <= nav.clientWidth - 16
    nav.scrollLeft = fits ? 0 : pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2
  }, [active, visible])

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

  // Icons8-kuvat (käyttäjä 31.12.2026); vertailuversioissa /kokeilu2 ja /kokeilu3 piirretyt.
  const tiles = useHomeClassic() ? FLAT_CATEGORY_TILES : ICON_CATEGORY_TILES

  return (
    <nav ref={navRef} className={`home-pills${visible ? ' is-visible' : ''}`} aria-label="Kategoriat, pikavalinta">
      {tiles.map((tile) => (
        <Link key={tile.label} to={tile.href} className="home-pills__pill" aria-current={tile.label === active ? 'page' : undefined}>
          <img src={tile.icon} alt="" aria-hidden="true" />
          {tile.label}
        </Link>
      ))}
    </nav>
  )
}
