import { Link } from 'react-router-dom'
import { useCart } from '../lib/CartContext.jsx'

// Header.jsx kuuntelee tätä ja avaa ostoskoripaneelin.
export const OPEN_CART_EVENT = 'bidrop:open-cart'

// Ostoskorinappi (käyttäjä 26.12.2026): avaa aina ostoskoripaneelin, josta
// jatketaan kassalle. Tyhjä kori vie ostoskorisivun tyhjään näkymään, samoin
// jos sivulla ei ole paneelia (kukaan ei kuittaa tapahtumaa).
export default function CartLink({ children, ...rest }) {
  const { count } = useCart()
  return (
    <Link
      to="/ostoskori"
      aria-label={`Ostoskori, ${count} ${count === 1 ? 'tuote' : 'tuotetta'}`}
      onClick={(e) => {
        if (count === 0) return
        const handled = !window.dispatchEvent(new Event(OPEN_CART_EVENT, { cancelable: true }))
        if (handled) e.preventDefault()
      }}
      {...rest}
    >
      {children}
    </Link>
  )
}
