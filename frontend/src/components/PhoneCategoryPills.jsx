import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import './PhoneCategoryPills.css'

// Kategoriat pillereinä: pois käytöstä, piirretty rivi palautettu (käyttäjä 31.12.2026).
export const SHOW_CATEGORY_PILLS = false

// Kaksi riviä vuorotellen, jotta tärkeimmät ovat alussa molemmilla riveillä.
const ROWS = [0, 1].map((row) => FLAT_CATEGORY_TILES.filter((_, index) => index % 2 === row))

export default function PhoneCategoryPills() {
  return (
    <nav className="cat-pills" aria-label="Kategoriat">
      {ROWS.map((row) => (
        <div key={row[0].label} className="cat-pills__row">
          {row.map(({ label, href, icon }) => (
            <Link key={label} to={href} className="cat-pills__pill">
              <img src={icon} alt="" />
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  )
}
