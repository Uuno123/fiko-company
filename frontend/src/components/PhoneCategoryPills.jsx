import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES, ICON_CATEGORY_TILES } from '../lib/flatCategories.js'
import { useHomeIcons } from '../lib/homeTrial.js'
import './PhoneCategoryPills.css'

// Puhelimen kategoriat yhtenä kuvarivinä ilman taustaa (käyttäjä 31.12.2026). Vanha home-cats-rivi: false.
export const SHOW_CATEGORY_PILLS = true

export default function PhoneCategoryPills() {
  const tiles = useHomeIcons() ? ICON_CATEGORY_TILES : FLAT_CATEGORY_TILES

  return (
    <nav className="cat-pills cat-pills--big" aria-label="Kategoriat">
      <div className="cat-pills__row">
        {tiles.map(({ label, href, icon }) => (
          <Link key={label} to={href} className="cat-pills__pill">
            <img src={icon} alt="" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
