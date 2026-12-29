import { Link } from 'react-router-dom'
import { useCart } from '../lib/CartContext.jsx'

// Header.jsx kuuntelee tätä ja avaa ostoskoripaneelin.
export const OPEN_CART_EVENT = 'bidrop:open-cart'

// Ostoskorinappi (käyttäjä 26.12.2026): avaa aina ostoskoripaneelin, josta
// jatketaan kassalle, tai ostoskorisivun, jos sivulla ei ole paneelia. Tyhjää
// koria ei näytetä, ei edes kirjautuneena (käyttäjä 29.12.2026).
export default function CartLink({ children, ...rest }) {
  const { count } = useCart()
  if (count === 0) return null
  return (
    <Link
      to="/ostoskori"
      aria-label={`Ostoskori, ${count} ${count === 1 ? 'tuote' : 'tuotetta'}`}
      onClick={(e) => {
        const handled = !window.dispatchEvent(new Event(OPEN_CART_EVENT, { cancelable: true }))
        if (handled) e.preventDefault()
      }}
      {...rest}
    >
      {children}
    </Link>
  )
}
