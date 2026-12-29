import { Link } from 'react-router-dom'
import Badge from './Badge.jsx'
import './Row.css'

// Sama rivi joka listassa: nimi, harmaa selite sen alla ja aika oikealla.
// state: tilan merkki nimen vieressä (Badge.jsx). active: rivi on auki listan vieressä.
export default function Row({ to, title, text, time, state, active }) {
  return (
    <li>
      <Link to={to} className="row" aria-current={active ? 'true' : undefined}>
        <span className="row__main">
          <span className="row__title">
            <b>{title}</b>
            {state && <Badge state={state} />}
          </span>
          <span>{text}</span>
        </span>
        <span className="row__time">{time}</span>
      </Link>
    </li>
  )
}
