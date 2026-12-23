import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronDown, Search } from 'lucide-react'
import CartIcon from './CartIcon.jsx'
import { OPEN_TRACKING_EVENT } from './ActiveOrderBubble.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { formatDisplayAddress } from '../lib/format.js'
import { ORDER_MODES, useOrderMode } from '../lib/orderMode.js'
import BottomSheet from './BottomSheet.jsx'

// Puhelimen osoiterivi headerin alla: osoite vasemmalla, haku, kello ja
// ostoskori oikealla. Sama kuin etusivulla; hakusivulla myös (käyttäjän
// pyyntö 10.12.2026 "osoite ja kaikki myös"). Tyylit Home.css:ssä.
export default function HomeMobileTop({ onSearch }) {
  const cart = useCart()
  const { isAuthenticated } = useAuth()
  const deliveryAddress = useDeliveryAddress()
  // Toimitus/Nouto kuten etusivulla (käyttäjä 23.12.2026): sama tallennettu valinta.
  const [orderMode, changeOrderMode] = useOrderMode()
  const [modeSheetOpen, setModeSheetOpen] = useState(false)

  return (
    <div className="home-mobile-top">
      <button
        type="button"
        className="home-address"
        aria-haspopup="dialog"
        aria-label={deliveryAddress ? `Toimitusosoite: ${deliveryAddress.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
        onClick={openAddressPicker}
      >
        <span className="home-address__label">Tuodaan heti</span>
        <span className="home-address__value">
          <svg className="home-address__stuck-pin" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.3 7.3 11.9a1 1 0 0 0 1.4 0C13.4 21.3 20 15.4 20 10a8 8 0 0 0-8-8Z"
              fill="currentColor"
            />
            <circle cx="12" cy="10" r="3" fill="#fff" />
          </svg>
          <span>
            {orderMode === 'pickup'
              ? `Lähellä: ${deliveryAddress ? deliveryAddress.label : 'Kuopion keskusta'}`
              : deliveryAddress
                ? formatDisplayAddress(deliveryAddress.full) || deliveryAddress.label
                : 'Lisää toimitusosoite'}
          </span>
          <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
        </span>
      </button>
      <button
        type="button"
        className="hm-mode"
        aria-label={`Tilaustapa: ${orderMode === 'pickup' ? 'Nouto' : 'Toimitus'}. Vaihda`}
        aria-haspopup="dialog"
        onClick={() => setModeSheetOpen(true)}
      >
        {ORDER_MODES.find((mode) => mode.value === orderMode)?.label}
        <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
      </button>
      {modeSheetOpen && (
        <BottomSheet compact onClose={() => setModeSheetOpen(false)} labelledBy="mode-sheet-title">
          {(close) => (
            <div className="mode-sheet">
              <h2 id="mode-sheet-title">Miten haluat tilata?</h2>
              <div className="mode-sheet__list" role="radiogroup" aria-labelledby="mode-sheet-title">
                {ORDER_MODES.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    role="radio"
                    aria-checked={orderMode === mode.value}
                    className={`mode-sheet__opt${orderMode === mode.value ? ' is-active' : ''}`}
                    onClick={() => {
                      changeOrderMode(mode.value)
                      close()
                    }}
                  >
                    <span className="mode-sheet__text">
                      <span className="mode-sheet__label">{mode.label}</span>
                      <span className="mode-sheet__note">{mode.note}</span>
                    </span>
                    <span className="mode-sheet__radio" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </BottomSheet>
      )}
      <div className="home-mobile-actions">
        <button type="button" className="home-mobile-icon" aria-label="Hae" onClick={onSearch}>
          <Search size={21} strokeWidth={2.2} aria-hidden="true" />
        </button>
        {/* Kello vain kirjautuneille (käyttäjä 22.12.2026). */}
        {isAuthenticated && (
          <Link
            to="/omat-tilaukset"
            className="home-mobile-icon home-mobile-bell"
            aria-label="Tilaukset ja ilmoitukset"
            onClick={(e) => {
              if (!document.querySelector('.header-order-clock')) return
              e.preventDefault()
              window.dispatchEvent(new Event(OPEN_TRACKING_EVENT))
            }}
          >
            <Bell size={21} strokeWidth={2.2} aria-hidden="true" />
          </Link>
          )}
        <Link to="/ostoskori" className="home-mobile-icon home-mobile-cart" aria-label={`Ostoskori, ${cart.count} tuotetta`}>
          <CartIcon size={21} />
          {cart.count > 0 && <span className="home-mobile-cart__badge">{cart.count}</span>}
        </Link>
      </div>
    </div>
  )
}
