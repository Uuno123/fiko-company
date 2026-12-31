import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'

// Puhelimen etusivun kategoriat piirrettyinä kuvakkeina ja nimi alla (käyttäjän
// valinta 31.12.2026: sama rivi kuin aiemmin). Tyylit Home.css (.home-cats).
export default function PhoneCategories() {
  return (
    <nav className="home-cats" aria-label="Kategoriat">
      {FLAT_CATEGORY_TILES.map((tile) => (
        <Link
          key={tile.label}
          to={tile.href}
          className="home-cat-tile"
          aria-label={tile.label}
        >
          <span className="home-cat-tile__art home-cat-tile__art--icon" aria-hidden="true">
            <img src={tile.icon} alt="" style={{ '--tile-scale': tile.scale ?? 1 }} />
          </span>
          <span className="home-cat-tile__label" aria-hidden="true">
            {tile.label}
          </span>
        </Link>
      ))}
    </nav>
  )
}
