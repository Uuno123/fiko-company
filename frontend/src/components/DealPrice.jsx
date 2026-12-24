import { dealPercent, dealPriceCents } from '../lib/dailyDeals.js'
import { formatPrice } from '../lib/format.js'

// Tuotteen hinta päivän tarjouksella (lib/dailyDeals.js) tai ravintolan omalla
// tarjouksella: alennettu hinta, vanha hinta yliviivattuna ja prosentti.
// Ajastimet poistettu kaikkialta (käyttäjä 24.12.2026).
function DealPrice({ item, className }) {
  const percent = dealPercent(item.id)
  // Ravintolan oma tarjous (0072): normaali hinta yliviivattuna.
  const was = item.original_price_cents
  const offerLive = !item.offer_ends_at || new Date(item.offer_ends_at) > new Date()
  if (!percent && was > item.price_cents && offerLive) {
    return (
      <span className={`${className} deal-price`}>
        <span className="deal-price__now">{formatPrice(item.price_cents)}</span>
        <s className="deal-price__was">{formatPrice(was)}</s>
        <span className="deal-price__tag">−{Math.round((1 - item.price_cents / was) * 100)} %</span>
      </span>
    )
  }
  if (!percent) return <span className={className}>{formatPrice(item.price_cents)}</span>
  return (
    <span className={`${className} deal-price`}>
      <span className="deal-price__now">{formatPrice(dealPriceCents(item))}</span>
      <s className="deal-price__was">{formatPrice(item.price_cents)}</s>
      <span className="deal-price__tag">−{percent} %</span>
    </span>
  )
}

export default DealPrice
