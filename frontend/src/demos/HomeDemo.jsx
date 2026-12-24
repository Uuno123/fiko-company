import { Link } from 'react-router-dom'
import { CouriersSlot } from '../components/HomeFeed.jsx'
import Home from '../pages/Home.jsx'
import { CourierPrices, CourierSmall, CourierStrip, CourierTalks } from './CourierVariants.jsx'
import './homeDemo.css'

const DEMOS = ['1', '2', '2a', '2b', '2c', '2d', '3']
const COURIERS = { '2a': CourierTalks, '2b': CourierStrip, '2c': CourierPrices, '2d': CourierSmall }

// Etusivudemot (24.12.2026): oikea etusivu sellaisenaan, vain puhelimen kortit
// vaihtuvat (homeDemo.css). 2a-2d = demo 2 eri kuljettajaosiolla.
export default function HomeDemo({ id }) {
  return (
    <div className={`hd hd--${id[0]}`}>
      <CouriersSlot.Provider value={COURIERS[id] ?? null}>
        <Home />
      </CouriersSlot.Provider>
      <nav className="hd-nav" aria-label="Etusivudemot">
        <Link to="/ravintolat">Nykyinen</Link>
        {DEMOS.map((d) => (
          <Link key={d} to={`/demo${d}`} aria-current={d === id ? 'page' : undefined}>
            {d.toUpperCase()}
          </Link>
        ))}
      </nav>
    </div>
  )
}
