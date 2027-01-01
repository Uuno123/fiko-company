import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Search } from 'lucide-react'
import CartIcon from './CartIcon.jsx'
import CartLink from './CartLink.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { ORDER_MODES, SHOW_MODE_CHOICE, useOrderMode } from '../lib/orderMode.js'
import OrderModeSheet from './OrderModeSheet.jsx'
import PhoneAddress from './PhoneAddress.jsx'

// Puhelimen osoiterivi headerin alla: osoite vasemmalla, haku, kello ja
// ostoskori oikealla. Sama kuin etusivulla; hakusivulla myös (käyttäjän
// pyyntö 10.12.2026 "osoite ja kaikki myös"). Tyylit Home.css:ssä.
export default function HomeMobileTop({ onSearch, streetOnly = false }) {
  const cart = useCart()
  // Toimitus/Nouto kuten etusivulla (käyttäjä 23.12.2026): sama tallennettu valinta.
  const [orderMode] = useOrderMode()
  const [modeSheetOpen, setModeSheetOpen] = useState(false)

  return (
    <div className="home-mobile-top">
      <PhoneAddress streetOnly={streetOnly} />
      {SHOW_MODE_CHOICE && <button
        type="button"
        className="hm-mode"
        aria-label={`Tilaustapa: ${orderMode === 'pickup' ? 'Nouto' : 'Toimitus'}. Vaihda`}
        aria-haspopup="dialog"
        onClick={() => setModeSheetOpen(true)}
      >
        {ORDER_MODES.find((mode) => mode.value === orderMode)?.label}
        <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
      </button>}
      {modeSheetOpen && <OrderModeSheet onClose={() => setModeSheetOpen(false)} />}
      <div className="home-mobile-actions">
        <button type="button" className="home-mobile-icon" aria-label="Hae" onClick={onSearch}>
          <Search size={21} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <CartLink className="home-mobile-icon home-mobile-cart">
          <CartIcon size={21} />
          <span className="home-mobile-cart__badge">{cart.count}</span>
        </CartLink>
      </div>
    </div>
  )
}
