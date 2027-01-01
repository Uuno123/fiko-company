import { ArrowLeft } from 'lucide-react'
import { SumRow } from './PhoneCheckout.jsx'
import { DELIVERY_PRICE_RANGE } from '../lib/delivery.js'
import { formatPrice } from '../lib/format.js'

// Korttimaksu puhelimella, sama ilme kuin kassalla (käyttäjä 29.12.2026): kentät
// heti ylhäällä ja lyhyt yhteenveto, tuotteet näkyivät jo kassalla. Summat ovat
// maksun omat (backend), koska ne kortilta varataan. children = korttikentät.
export default function PhoneCardPayment({ restaurantName, intent, isDelivery, distanceLabel, busy, error, note, children, payButton, onBack }) {
  const { serviceFeeCents = 0, discountCents = 0, premiumFeeCents = 0 } = intent
  return (
    <div className="kassa kassa--card">
      <header className="kassa__top">
        <button type="button" className="kassa__close" aria-label="Takaisin kassalle" disabled={busy} onClick={onBack}>
          <ArrowLeft size={22} strokeWidth={2} aria-hidden="true" />
        </button>
        <h1>
          Maksu
          <small>{restaurantName}</small>
        </h1>
      </header>
      <div className="kassa__body">
        <section>
          <h2>Maksukortti</h2>
          {error && (
            <p className="kassa__error" role="alert">
              {error}
            </p>
          )}
          {children}
          <p className="kassa__note">{note}</p>
        </section>
        <h2>Yhteenveto</h2>
        <dl className="kassa__sums">
          <SumRow label="Tuotteet" value={formatPrice(intent.totalCents - serviceFeeCents + discountCents)} />
          {discountCents > 0 && <SumRow label="Alennus" value={`−${formatPrice(discountCents)}`} className="is-discount" />}
          {serviceFeeCents > 0 && <SumRow label="Palvelumaksu" value={formatPrice(serviceFeeCents)} />}
          {premiumFeeCents > 0 && <SumRow label="Premium-kuljetus" value={formatPrice(premiumFeeCents)} />}
          <SumRow label={isDelivery ? `Kuljetus${distanceLabel}` : 'Nouto'} value={isDelivery ? DELIVERY_PRICE_RANGE : formatPrice(0)} />
          <SumRow label="Yhteensä" value={formatPrice(intent.totalCents + premiumFeeCents)} className="is-total" />
        </dl>
      </div>
      <div className="kassa__bar">{payButton}</div>
    </div>
  )
}
