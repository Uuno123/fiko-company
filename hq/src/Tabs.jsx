import { Link } from 'react-router-dom'
import './Tabs.css'

// Sivun välilehdet: [{ title, to, count }]. Valinta on osoitteessa, jotta
// avatusta asiasta palataan samaan listaan.
export default function Tabs({ label, items, open }) {
  return (
    <nav className="tabs" aria-label={label}>
      {items.map(({ title, to, count }) => (
        <Link key={title} to={to} replace aria-current={title === open ? 'true' : undefined}>
          {title} <span>{count}</span>
        </Link>
      ))}
    </nav>
  )
}
