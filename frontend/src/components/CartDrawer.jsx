import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, ArrowLeft } from 'lucide-react'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { useCart } from '../lib/CartContext.jsx'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { formatDisplayAddress, headerName } from '../lib/format.js'
import './CartDrawer.css'

const linePrice = (line) => line.unitPriceCents ?? line.item.price_cents

function CartLine({ line, restaurantId, formatPrice }) {
  const { setQuantity } = useCart()
  const { item, quantity } = line
  // Toive ravintolalle omalle rivilleen lisien alle.
  const extras = (line.selectedOptions ?? []).filter((o) => o.groupId !== 'toive')
  const note = line.selectedOptions?.find((o) => o.groupId === 'toive')
  const change = (next) => setQuantity(restaurantId, item.id, next, line.optionsKey ?? null)
  return (
    <li className="cart-side__line">
      <span className="cart-side__media">
        {item.image_url ? <img src={item.image_url} alt="" /> : <RestaurantAvatarPlaceholder name={item.name} size="thumb" />}
      </span>
      <span className="cart-side__info">
        {/* Sitova tavuviiva: "-ateria" ei katkea viivan kohdalta. */}
        <span className="cart-side__name">{item.name.replace(/(\s)-/g, '$1\u2011')}</span>
        {extras.length > 0 && <small>{extras.map((o) => o.name).join(', ')}</small>}
        {note && <small>{note.name}</small>}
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
// Yläosassa vain ✕, ravintolan nimi ja minne tilaus tuodaan (käyttäjä 29.12.2026).
export default function CartDrawer({ cart, serviceFeeCents, pickup, onClose }) {
  const single = cart.groups.length === 1
  const address = useDeliveryAddress()
  // Katu ja kaupunki ilman postinumeroa, kuten yläpalkissa.
  const addressText = address ? formatDisplayAddress(address.full)?.replace(/,?\s*\d{5}\s+/, ', ') || address.label : null

  // Vieritettäessä ravintolan nimi siirtyy yläpalkin keskelle, ✕ vasemmalla ja
  // Tyhjennä oikealla (käyttäjä 29.12.2026). Monta ravintolaa: ylimpänä näkyvä.
  const [topName, setTopName] = useState('')
  function onScroll(e) {
    const edge = e.currentTarget.getBoundingClientRect().top
    const passed = [...e.currentTarget.querySelectorAll('h2')].filter((title) => title.getBoundingClientRect().bottom <= edge)
    setTopName(passed.at(-1)?.textContent ?? '')
  }

  // Tyhjennys heti yhdellä painalluksella, ei varmistusta (käyttäjä 29.12.2026).
  function clear() {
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
        <header className={`cart-side__head${topName ? ' is-scrolled' : ''}`}>
          <button type="button" className="cart-side__close" aria-label="Sulje ostoskori" onClick={onClose}>
            <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
          </button>
          <span className={`cart-side__top-name${topName ? ' is-visible' : ''}`} aria-hidden="true">
            {headerName(topName)}
          </span>
          <button type="button" className="cart-side__clear" onClick={clear}>
            Tyhjennä
          </button>
        </header>

        <div className="cart-side__body" onScroll={onScroll}>
          {cart.groups.map((group) => (
            <section key={group.restaurantId} className="cart-side__group">
              <div className="cart-side__place">
                <h2>{group.restaurantName}</h2>
                {!single && (
                  <button type="button" aria-label={`Tyhjennä ${group.restaurantName} korista`} onClick={() => cart.onClearRestaurant(group.restaurantId)}>
                    Poista
                  </button>
                )}
              </div>
              {pickup ? (
                <p className="cart-side__where">Nouto ravintolasta</p>
              ) : (
                <p className="cart-side__where">
                  {addressText && 'Kuljetetaan: '}
                  <button type="button" onClick={openAddressPicker}>
                    {addressText ?? 'Lisää toimitusosoite'}
                  </button>
                </p>
              )}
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
          <button type="button" className="cart-side__continue" onClick={onClose}>
            Jatka ostoksia
          </button>
        </footer>
      </aside>
    </>,
    document.body,
  )
}
