import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import DealPrice from './DealPrice.jsx'
import { AddButton, HRow } from './SearchSuggest.jsx'
import { restaurantLogo } from '../lib/brandLogos.js'
import { formatEta } from '../lib/delivery.js'
import { CHEAPEST_COURIER_CENTS } from '../lib/demoCouriers.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import { formatPrice, restaurantTitle } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import './ShopResults.css'

// Hakutulos ravintoloittain (käyttäjän mallikuva 1.1.2027): logo, nimi ja toimituksen
// tiedot, alla hakuun osuvat tuotteet vierekkäin. Sama puhelimella ja tietokoneella.
export default function ShopResults({ groups, pickup, onNavigate }) {
  return groups.map(({ restaurant, items }) => {
    const href = `/ravintola/${restaurant.id}`
    const logo = restaurantLogo(restaurant)
    const image = logo?.src ?? restaurant.image_url
    const eta = formatEta(restaurant.pickup_estimate_minutes)
    const fee = restaurant.free_delivery ? formatPrice(0) : `alk. ${formatPrice(CHEAPEST_COURIER_CENTS)}`
    // Sama rivi kuin etusivun korteissa: arvio, aika ja toimitus tekstinä (käyttäjä 1.1.2027).
    const details = [restaurant.is_open === false && 'Suljettu', eta, pickup ? 'Nouto' : `Toimitus ${fee}`].filter(Boolean).join(' · ')
    return (
      <section className="shop-result" key={restaurant.id}>
        <Link to={href} className="shop-result__head" onClick={onNavigate}>
          <span
            className={`shop-result__logo${logo && !logo.full ? ' is-logo' : ''}`}
            style={logo?.bg ? { background: logo.bg } : undefined}
          >
            {image && <img src={image} alt="" />}
          </span>
          <span className="shop-result__text">
            <strong>{restaurantTitle(restaurant.name)}</strong>
            <span className="shop-result__meta">
              {restaurant.rating != null && (
                <>
                  <b>{formatStars(restaurant.rating)}</b>
                  <Star size={12} strokeWidth={0} fill="currentColor" aria-hidden="true" />({roundedReviewCount(reviewCountFor(restaurant))}) ·{' '}
                </>
              )}
              {details}
            </span>
          </span>
        </Link>
        <HRow count={items.length}>
          {items.map((item) => (
            <Link to={href} className="shop-result__item" key={item.id} onMouseDown={(e) => e.preventDefault()} onClick={onNavigate}>
              <span className="shop-result__media">
                <img src={item.image_url} alt="" loading="lazy" />
                <AddButton item={item} onNavigate={onNavigate} />
              </span>
              <DealPrice item={item} className="shop-result__price" />
              <span className="shop-result__name">{item.name}</span>
            </Link>
          ))}
        </HRow>
      </section>
    )
  })
}
