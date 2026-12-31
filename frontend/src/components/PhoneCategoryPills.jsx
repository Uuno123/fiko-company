import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { useHomeTrial } from '../lib/homeTrial.js'
import './PhoneCategoryPills.css'

// Puhelimen kategoriat pillereinä (käyttäjä 31.12.2026, Icons8-kuvien kanssa). Iso kuvarivi takaisin: false.
export const SHOW_CATEGORY_PILLS = true

// Kaksi riviä vuorotellen, jotta tärkeimmät ovat alussa molemmilla riveillä.
const PILL_ROWS = [0, 1].map((row) => FLAT_CATEGORY_TILES.filter((_, index) => index % 2 === row))

// Kokeiluversiossa (lib/homeTrial.js) yksi kuvarivi ilman taustaa.
const TRIAL_ROWS = [FLAT_CATEGORY_TILES]

export default function PhoneCategoryPills() {
  const trial = useHomeTrial()
  const rows = trial ? TRIAL_ROWS : PILL_ROWS

  return (
    <>
      {/* Pieni, huomaamaton teksti; sama kuin puhelimen haussa (käyttäjä 31.12.2026). */}
      <p className="cat-pills-title">Mitä tekis mieli?</p>
      <nav className={`cat-pills${trial ? ' cat-pills--big' : ''}`} aria-label="Kategoriat">
        {rows.map((row) => (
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
