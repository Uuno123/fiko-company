import { Link } from 'react-router-dom'
import { OWN_CATEGORY_TILES } from '../lib/flatCategories.js'
import './MainCategories.css'

// Puhelimen pääsivun kategoriat pieninä piirroksina (käyttäjä 1.1.2027).
export default function MainCategories() {
  return (
    <nav className="main-cats" aria-label="Kategoriat">
      {OWN_CATEGORY_TILES.map((tile) => (
        <Link key={tile.label} to={tile.href} className="main-cats__tile">
          <img src={tile.icon} alt="" width="46" height="46" />
          {tile.label}
        </Link>
      ))}
    </nav>
  )
}
