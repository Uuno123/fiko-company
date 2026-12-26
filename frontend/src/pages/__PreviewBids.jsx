/* TEMPORARY PREVIEW FILE - not part of the app, not linked from anywhere, safe to delete.
   Renders the post-order courier chat so it can be reviewed without placing a real order. */
import DeliveryBidChat from '../components/DeliveryBidChat.jsx'
import PaySuccessOverlay from '../components/PaySuccessOverlay.jsx'
import './Cart.css'

export default function PreviewBids() {
  const pay = new URLSearchParams(window.location.search).get('pay')
  return (
    <div className="page page--cart">
      {pay && <PaySuccessOverlay phase={pay} method="apple" amountCents={1153} />}
      <main className="cart-page">
        <div className="order-radar--chat">
          <a href="/ravintolat" className="order-radar__home" aria-label="Etusivulle">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <DeliveryBidChat orderId="preview-order"
            details={{
              order_number: '0064',
              delivery_method: 'delivery',
              delivery_address: 'Puijonkatu 15 A 12, 70100 Kuopio',
              restaurants: { name: 'Burger Talli' },
              order_items: [
                { id: 1, name: 'Juustohampurilaisateria', quantity: 2, unit_price_cents: 1190, selected_options: [{ name: 'Iso' }, { name: 'Ranskalaiset' }] },
                { id: 2, name: 'Pepsi Max 0,5 l', quantity: 1, unit_price_cents: 290 },
              ],
              service_fee_cents: 99,
              total_cents: 2769,
            }} doneAction={<a href="/ravintolat" className="bid-chat__cta">Etusivulle</a>} />
        </div>
      </main>
    </div>
  )
}
