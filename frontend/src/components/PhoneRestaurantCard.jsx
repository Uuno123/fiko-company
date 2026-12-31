import { Link } from 'react-router-dom'
import { formatEta } from '../lib/delivery.js'
import { formatPrice, headerName } from '../lib/format.js'
import { offerBadge } from '../lib/offers.js'
import { formatStars } from '../lib/score.js'
import { CHEAPEST_COURIER_CENTS } from '../lib/demoCouriers.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import './PhoneRestaurantCard.css'

// Nimi lyhyenä: "Hook Kuopio" -> "Hook". McDonald'sissa myös katu, "McDonald's
// Tehdaskatu" (käyttäjä 31.12.2026). Koko nimi näkyy ravintolan sivulla.
const cardName = (name = '') =>
  name.startsWith("McDonald's") ? headerName(name) : name.replace(/\s*\/?\s+Kuopio\b.*$/, '') || name

// Bidropin ravintolakortti (käyttäjän päätös 31.12.2026, kokeilukortti 16):
// pieni neliökuva, tarjous ja arvio sen kulmissa, alla nimi, toimitus ja aika.
export default function PhoneRestaurantCard({ restaurant }) {
  const { id, name, image_url: image, rating, free_delivery: free, pickup_estimate_minutes: minutes, isPlaceholder } = restaurant
  const eta = formatEta(minutes)
  const closed = restaurant.is_open === false
  const reviews = roundedReviewCount(reviewCountFor(restaurant))
  // McDonald'sin kuvaan on painettu jo "-20%", joten merkkiä ei näytetä kahdesti.
  const badge = name.startsWith("McDonald's") ? null : offerBadge(restaurant)
  const percent = String(badge?.value ?? '').replace(/[^0-9]/g, '')
  const Wrapper = isPlaceholder || !id ? 'div' : Link
  const props = Wrapper === Link ? { to: `/ravintola/${id}` } : {}

  return (
    <Wrapper className={`phone-card${closed ? ' is-closed' : ''}`} {...props}>
      <div className="phone-card__media">
        <img
          className="phone-card__image"
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
        />
        {percent && <span className="phone-card__offer">−{percent} % valituista</span>}
        {rating != null && (
          <span className="phone-card__rating" aria-label={`Arvio ${formatStars(rating)}, ${reviews} arvostelua`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M12 2.5l2.94 6.1 6.56.8-4.84 4.6 1.24 6.6L12 17.4l-5.9 3.2 1.24-6.6L2.5 9.4l6.56-.8z" />
            </svg>
            <b>{formatStars(rating)}</b> ({reviews})
          </span>
        )}
      </div>
      <h3 className="phone-card__name">{cardName(name)}</h3>
      {/* Toimitus omalla rivillään kuten aiemmissa neliökorteissa (käyttäjä 31.12.2026). */}
      <p className={`phone-card__meta${free && !closed ? ' phone-card__free' : ''}`}>
        {closed ? 'Suljettu nyt' : free ? 'Ilmainen toimitus' : `Kuljettajat alk. ${formatPrice(CHEAPEST_COURIER_CENTS)}`}
      </p>
      {eta && !closed && <p className="phone-card__meta">{eta}</p>}
    </Wrapper>
  )
}
