import { Link } from 'react-router-dom'
import { FLAT_CATEGORY_TILES } from '../lib/flatCategories.js'
import { TRIAL_LOOK } from '../lib/trialLook.js'
import './PhoneCategoryPills.css'

// Kategoriat pillereinä (käyttäjä 31.12.2026). Kokeilu (lib/trialLook.js), kunnes
// kuvakkeille on lupa tai omat tilalle; muuten entinen piirretty rivi.
export const SHOW_CATEGORY_PILLS = TRIAL_LOOK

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
