import { useLocation } from 'react-router-dom'
import CartLink from './CartLink.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { serviceFeeFor } from '../lib/delivery.js'
import { formatPrice } from '../lib/format.js'
import { useOrderMode } from '../lib/orderMode.js'
import './FloatingCart.css'

// Leijuva nappi alareunassa, kun korissa on jotain (käyttäjä 29.12.2026). Vain
// puhelimella ravintolan sivulla. Etusivulla ja haussa kori on yläpalkissa.
// Sama summa kuin korissa.
export default function FloatingCart() {
  const { pathname } = useLocation()
  const { groups, totalCents } = useCart()
  const [orderMode] = useOrderMode()
  if (!pathname.startsWith('/ravintola/')) return null
  return (
    <CartLink className="floating-cart">
      <span>Näytä ostoskori</span>
      <span>{formatPrice(totalCents + groups.length * serviceFeeFor(orderMode))}</span>
    </CartLink>
  )
}
