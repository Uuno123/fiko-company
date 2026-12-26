import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, X } from 'lucide-react'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { useCart } from '../lib/CartContext.jsx'
import './CartDrawer.css'

const linePrice = (line) => line.unitPriceCents ?? line.item.price_cents
const countText = (count) => `${count} ${count === 1 ? 'tuote' : 'tuotetta'}`

function CartLine({ line, restaurantId, formatPrice }) {
  const { setQuantity } = useCart()
  const { item, quantity } = line
  const change = (next) => setQuantity(restaurantId, item.id, next, line.optionsKey ?? null)
  return (
    <li className="cart-side__line">
      <span className="cart-side__media">
        {item.image_url ? <img src={item.image_url} alt="" /> : <RestaurantAvatarPlaceholder name={item.name} size="thumb" />}
      </span>
      <span className="cart-side__info">
        {/* Sitova tavuviiva: "-ateria" ei katkea viivan kohdalta. */}
        <span className="cart-side__name">{item.name.replace(/(\s)-/g, '$1\u2011')}</span>
        {line.selectedOptions?.length > 0 && <small>{line.selectedOptions.map((o) => o.name).join(', ')}</small>}
        <strong>{formatPrice(quantity * linePrice(line))}</strong>
      </span>
      <span className="cart-side__stepper">
        <button type="button" aria-label={quantity === 1 ? `Poista ${item.name}` : `Vähennä: ${item.name}`} onClick={() => change(quantity - 1)}>
          {quantity === 1 ? <Trash2 size={16} strokeWidth={2} aria-hidden="true" /> : <Minus size={16} strokeWidth={2.2} aria-hidden="true" />}
        </button>
        <span aria-live="polite">{quantity}</span>
        <button type="button" aria-label={`Lisää: ${item.name}`} onClick={() => change(quantity + 1)}>
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </span>
    </li>
  )
}

// Ostoskoripaneeli (käyttäjä 27.12.2026): tuoterivit ja summat ohuin viivoin kuten
// kassalla, kassanappi kiinni alareunassa ja tyhjennys ylhäällä, kaukana siitä.
export default function CartDrawer({ cart, serviceFeeCents, pickup, onClose }) {
  const [confirmClear, setConfirmClear] = useState(false)
  const single = cart.groups.length === 1

  // Tyhjennys vaatii toisen painalluksen; varmistus peruuntuu itsestään.
  useEffect(() => {
    if (!confirmClear) return undefined
    const timer = setTimeout(() => setConfirmClear(false), 3000)
    return () => clearTimeout(timer)
  }, [confirmClear])

  function clear() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    cart.onClear()
    onClose()
  }

  const checkout = (cents) => (
    <Link to="/ostoskori" className="cart-side__checkout" onClick={onClose}>
      <span>Siirry kassalle</span>
      <span>{cart.formatPrice(cents)}</span>
    </Link>
  )
  const totalOf = (group) => group.lines.reduce((sum, line) => sum + line.quantity * linePrice(line), 0) + serviceFeeCents

  return createPortal(
    <>
      <div className="cart-side-backdrop" onClick={onClose} />
      <aside className="cart-side" role="dialog" aria-label="Ostoskori">
        <header className="cart-side__head">
          <h2>Ostoskorisi</h2>
          <p>
            {countText(cart.count)}
            <button type="button" className={confirmClear ? 'is-confirm' : undefined} onClick={clear}>
              {confirmClear ? 'Tyhjennetäänkö?' : 'Tyhjennä'}
            </button>
          </p>
          <button type="button" className="cart-side__close" aria-label="Sulje ostoskori" onClick={onClose}>
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        <div className="cart-side__body">
          {cart.groups.map((group) => (
            <section key={group.restaurantId} className="cart-side__group">
              <div className="cart-side__place">
                <h3>{group.restaurantName}</h3>
                {!single && (
                  <button type="button" aria-label={`Tyhjennä ${group.restaurantName} korista`} onClick={() => cart.onClearRestaurant(group.restaurantId)}>
                    Poista
                  </button>
                )}
              </div>
              <ul>
                {group.lines.map((line) => (
                  <CartLine
                    key={line.item.id + (line.optionsKey ?? '')}
                    line={line}
                    restaurantId={group.restaurantId}
                    formatPrice={cart.formatPrice}
                  />
                ))}
              </ul>
              <Link to={`/ravintola/${group.restaurantId}`} className="cart-side__add" onClick={onClose}>
                <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
                Lisää tuotteita
              </Link>
              <dl>
                {serviceFeeCents > 0 && (
                  <div>
                    <dt>Palvelumaksu</dt>
                    <dd>{cart.formatPrice(serviceFeeCents)}</dd>
                  </div>
                )}
                {/* Hinta neuvotellaan kuljettajien kanssa vasta maksun jälkeen. */}
                <div>
                  <dt>{pickup ? 'Nouto' : 'Toimitus'}</dt>
                  <dd>{pickup ? 'Haet itse, 0 €' : 'Sovitaan maksun jälkeen'}</dd>
                </div>
              </dl>
              {!single && checkout(totalOf(group))}
            </section>
          ))}
        </div>

        <footer className="cart-side__foot">
          {single ? (
            checkout(totalOf(cart.groups[0]))
          ) : (
            <p>
              <span>Yhteensä</span>
              <span>{cart.formatPrice(cart.totalCents + cart.groups.length * serviceFeeCents)}</span>
            </p>
          )}
        </footer>
      </aside>
    </>,
    document.body,
  )
}
