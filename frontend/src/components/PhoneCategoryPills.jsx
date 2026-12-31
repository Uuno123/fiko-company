import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import './PhoneCategoryPills.css'

// Puhelimen kategoriat pillereinä (käyttäjä 31.12.2026, Icons8-kuvien kanssa). Iso kuvarivi takaisin: false.
export const SHOW_CATEGORY_PILLS = true

// Kaksi riviä vuorotellen, jotta tärkeimmät ovat alussa molemmilla riveillä.
const ROWS = [0, 1].map((row) => FLAT_CATEGORY_TILES.filter((_, index) => index % 2 === row))

export default function PhoneCategoryPills() {
  return (
    <>
      {/* Pieni, huomaamaton teksti; sama kuin puhelimen haussa (käyttäjä 31.12.2026). */}
      <p className="cat-pills-title">Mitä tekis mieli?</p>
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
    </>
  )
}
