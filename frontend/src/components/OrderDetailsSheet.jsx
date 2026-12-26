import { createPortal } from 'react-dom'
import BottomSheet from './BottomSheet.jsx'
import { formatPrice } from '../lib/format.js'
import './OrderDetailsSheet.css'

// Tilauksen tiedot kuljettajakeskustelun päälle (käyttäjä 26.12.2026): ravintola,
// osoite, tuotteet ja hinnat. deliveryCents = sovittu kuljetushinta tai null, kun
// hinnasta vielä sovitaan. order.total_cents on ilman kuljetusta.
export default function OrderDetailsSheet({ order, deliveryCents = null, onClose }) {
  const restaurant = order.restaurants
  const address = order.delivery_method === 'delivery' ? order.delivery_address : restaurant?.address
  return createPortal(
    <BottomSheet compact onClose={onClose} labelledBy="order-details-title">
      <div className="order-details">
        <h2 id="order-details-title">Tilauksen tiedot</h2>
        <dl className="order-details__facts">
          <div>
            <dt>Ravintola</dt>
            <dd>{restaurant?.name ?? 'Ravintola'}</dd>
          </div>
          {address && (
            <div>
              <dt>{order.delivery_method === 'delivery' ? 'Toimitusosoite' : 'Noutopaikka'}</dt>
              <dd>{address}</dd>
            </div>
          )}
          {order.order_number && (
            <div>
              <dt>Tilausnumero</dt>
              <dd>{order.order_number}</dd>
            </div>
          )}
        </dl>

        <ul className="order-details__lines">
          {(order.order_items ?? []).map((line, index) => (
            <li key={line.id ?? index}>
              <span>
                {line.quantity} × {line.name}
                {line.selected_options?.length > 0 && <small>{line.selected_options.map((o) => o.name).join(', ')}</small>}
              </span>
              <span>{formatPrice((line.unit_price_cents ?? line.price_cents) * line.quantity)}</span>
            </li>
          ))}
        </ul>

        <div className="order-details__sums">
          {order.service_fee_cents > 0 && (
            <p>
              <span>Palvelumaksu</span>
              <span>{formatPrice(order.service_fee_cents)}</span>
            </p>
          )}
          {order.discount_cents > 0 && (
            <p>
              <span>Alennus{order.promo_code ? ` (${order.promo_code})` : ''}</span>
              <span>−{formatPrice(order.discount_cents)}</span>
            </p>
          )}
          <p>
            <span>Toimitus</span>
            <span>{deliveryCents != null ? formatPrice(deliveryCents) : 'Sovitaan kuljettajan kanssa'}</span>
          </p>
          <p className="order-details__total">
            <span>{deliveryCents != null ? 'Yhteensä' : 'Yhteensä ilman toimitusta'}</span>
            <span>{formatPrice(order.total_cents + (deliveryCents ?? 0))}</span>
          </p>
        </div>
      </div>
    </BottomSheet>,
    document.body,
  )
}
