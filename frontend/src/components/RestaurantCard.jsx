import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import RestaurantAvatarPlaceholder from './RestaurantAvatarPlaceholder.jsx'
import { ScoreSmiley } from './Smiley.jsx'
import { formatEta } from '../lib/delivery.js'
import { DELIVERY_BID } from '../lib/deliveryTime.js'
import { formatPrice } from '../lib/format.js'
import { formatStars } from '../lib/score.js'
import { offerBadge } from '../lib/offers.js'
import { reviewCountFor, roundedReviewCount } from '../lib/demoReviews.js'
import './RestaurantCard.css'

// Tarjousmerkit ja niiden sääntö: lib/offers.js (jaettu ravintolasivun kanssa).

// Bidropin oma kortti (käyttäjä 11.12.2026: ei Uber Eatsin kopiota):
// arvio nimen vieressä ja alarivillä
// toimitusmaksu ("Toimitusmaksu alk. 1,99 €").
// Vanha kortti takaisin: BIDROP_CARD = false.
const BIDROP_CARD = true
// Tiivis kortti (käyttäjän speksi 23.12.2026): lyhyt alennuslappu "−30 % valituista"
// ja aika + hinta samalla rivillä. Vanha takaisin: COMPACT_CARD = false.
const COMPACT_CARD = true

function RestaurantCard({
  restaurant,
  disabled,
  isFavorite,
  onToggleFavorite,
  badgeStyle = 'corner',
}) {
  const {
    id,
    name,
    image_url: imageUrl,
    is_open: isOpen,
    rating,
    free_delivery: freeDelivery,
    pickup_estimate_minutes: pickupEstimateMinutes,
    sponsored,
  } = restaurant

  const etaRange = formatEta(pickupEstimateMinutes)
  const badge = offerBadge(restaurant)

  // Yksi tietorivi: arvosana · aika · kuljetus (käyttäjän pyyntö 3.11.2026).
  // Etäisyys pois korteista; etäisyys vaikuttaa edelleen järjestykseen, lib/ranking.js).
  // Kiinni olevaa ravintolaa ei merkitä tekstillä vaan himmennetyllä kortilla
  // (.restaurant-card--closed).
  const stats = [
    rating != null && (
      <span key="rating" className="restaurant-card__stat restaurant-card__stat--rating">
        {/* Hymiö ja arvosana 0–10 (tähtien tilalle 28.10.2026, lib/score.js). */}
        {/* Ensin numero, sitten tähti: "4,8★(489)" (käyttäjän pyyntö 9.12.2026). */}
        {formatStars(rating)}
        <ScoreSmiley rating={rating} />
        {/* Arvostelujen määrä suluissa (käyttäjän pyyntö 9.12.2026). */}
        <span className="restaurant-card__reviews">({reviewCountFor(restaurant)})</span>
      </span>
    ),
    etaRange && (
      <span key="eta" className="restaurant-card__stat">
        {etaRange}
      </span>
    ),
    // Kuljetus tietorivillä: hinta, tai ilmainen kuljetus pienenä badgena
    // (käyttäjän pyyntö 3.11.2026: ei omalle riville).
    // Toimitusmaksu-sanalla, ilmainen kuljetus muodossa 0,00 € (käyttäjän pyyntö 9.12.2026).
    freeDelivery ? (
      <span key="fee" className="restaurant-card__stat restaurant-card__bid restaurant-card__bid--free">
        Toimitusmaksu {formatPrice(0)}
      </span>
    ) : (
      // Hintatarjous näkyviin kortissa (käyttäjän valinta 3.11.2026): logon
      // oranssi piste ja "Tarjoa" hinnan edessä - kuljettajat tarjoavat, asiakas valitsee.
      <span
        key="fee"
        className="restaurant-card__stat restaurant-card__bid"
        title="Kuljettajat tarjoavat hintaa, sinä valitset"
      >
        {/* Tarjouskilpailu näkyviin (20.11.2026, vähemmän Woltin näköinen):
            kolikkoikoni ja "Kuljetus alk." halvimmasta mahdollisesta hinnasta. */}
        Toimitusmaksu alk. {formatPrice(DELIVERY_BID.minCents)}
      </span>
    ),
  ].filter(Boolean)

  const Wrapper = disabled ? 'div' : Link
  const wrapperProps = disabled ? { 'aria-disabled': true, tabIndex: -1 } : { to: `/ravintola/${id}` }

  return (
    <Wrapper
      {...wrapperProps}
      className={`restaurant-card${BIDROP_CARD ? ' restaurant-card--bidrop' : ''}${isOpen ? '' : ' restaurant-card--closed'}${disabled ? ' restaurant-card--disabled' : ''}`}
    >
      <div className="restaurant-card__media">
        {imageUrl ? (
          <img src={imageUrl} alt={name} loading="lazy" decoding="async" />
        ) : (
          <RestaurantAvatarPlaceholder name={name} />
        )}

        {/* Pyöreä tarra nostoriveillä kuvan päällä; tavallisilla riveillä tarjous
            on kortin alaosassa tietorivin alla (käyttäjän pyyntö 3.11.2026). */}
        {/* Tarjouslappu kuvan vasemmassa yläkulmassa (käyttäjä 22.12.2026). */}
        {BIDROP_CARD && badge && badgeStyle !== 'sticker' && /\d/.test(String(badge.value)) && (
          <span className="restaurant-card__offer-strip">
            {/* Sama sanamuoto kaikissa (käyttäjä 22.12.2026). */}
            {COMPACT_CARD
              ? `−${String(badge.value).replace(/[^0-9]/g, '')} % valituista`
              : `${String(badge.value).replace(/[^0-9]/g, '')}% säästöä valituista tuotteista`}
          </span>
        )}

        {badge && badgeStyle === 'sticker' && (
          <span className={`offer-badge offer-badge--${badgeStyle} offer-badge--${badge.tone}`}>
            <strong>{badge.value}</strong>
            <span>{badge.note}</span>
          </span>
        )}
      </div>

      <div className="restaurant-card__body">
        <div className="restaurant-card__heading">
          <h3>
            <span className="restaurant-card__name-text">{name}</span>
            {/* Punainen piste nimen perässä (käyttäjän malli 22.12.2026). */}
            {BIDROP_CARD && <span className="restaurant-card__name-dot" aria-hidden="true" />}
          </h3>
          {/* Arvio omalla rivillään (käyttäjän mallikortti 22.12.2026). */}
          {/* Maksettu näkyvyys merkitään aina (lib/ranking.js). */}
          {sponsored && <span className="restaurant-card__sponsored">Sponsoroitu</span>}
          {/* Sydän nimen vieressä Uber Eatsin tapaan (29.10.2026, aiemmin kuvan
              kulmassa). Puhelimella piilossa (RestaurantCard.css). */}
            {onToggleFavorite && (
              <button
                type="button"
                className={`restaurant-card__fav${isFavorite ? ' restaurant-card__fav--active' : ''}`}
                aria-label={isFavorite ? `Poista ${name} suosikeista` : `Lisää ${name} suosikkeihin`}
                aria-pressed={isFavorite}
                onClick={(e) => {
                  // Kortti on linkki, joten estetään navigointi sydäntä painettaessa.
                  e.preventDefault()
                  e.stopPropagation()
                  onToggleFavorite(id)
                }}
              >
                <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            )}
        </div>

        {/* Toinen rivi: toimitusmaksu · aika (arvio nimen perässä, 22.12.2026). */}
        {BIDROP_CARD && COMPACT_CARD ? (
          (() => {
            // "Toimitus 0 €" / "Toimitus 1,99 €" (käyttäjän ohje 23.12.2026);
            // ruudunlukija kuulee edelleen "alkaen".
            const priceText = freeDelivery ? formatPrice(0) : `alk. ${formatPrice(DELIVERY_BID.minCents)}`
            const priceLabel = freeDelivery ? `toimitusmaksu ${formatPrice(0)}` : `toimitusmaksu alkaen ${formatPrice(DELIVERY_BID.minCents)}`
            const label = [etaRange && `Toimitusaika ${etaRange}`, priceLabel].filter(Boolean).join(', ')
            return (
              <div className="restaurant-card__meta restaurant-card__meta--compact" aria-label={label.charAt(0).toUpperCase() + label.slice(1)}>
                {etaRange && <span aria-hidden="true">{etaRange}</span>}
                {etaRange && <span className="restaurant-card__compact-sep" aria-hidden="true"> · </span>}
                <span aria-hidden="true">Toimitusmaksu {priceText}</span>
              </div>
            )
          })()
        ) : BIDROP_CARD ? (
          <div className="restaurant-card__meta restaurant-card__meta--bidrop restaurant-card__meta--rating">
            {freeDelivery ? (
              <span>Toimitusmaksu <span className="fee-free-red">{formatPrice(0)}</span></span>
            ) : (
              <span title="Kuljettajat tarjoavat hintaa, sinä valitset">
                Toimitusmaksu alk. {formatPrice(DELIVERY_BID.minCents)}
              </span>
            )}
          </div>
        ) : null}
        {/* Kolmas rivi: 4,2★ (230+) · 10 min (käyttäjän mallikortti 22.12.2026). */}
        {BIDROP_CARD ? (
          <div className="restaurant-card__meta restaurant-card__meta--bidrop restaurant-card__meta--rating restaurant-card__meta--third">
            {rating != null && (
              <span className="restaurant-card__rating-line">
                {formatStars(rating)}
                {/* SVG-tähti: fonteissa ei ole ★-merkkiä, joten se tuli varafontista. */}
                <svg className="restaurant-card__rating-star" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
                  <path fill="currentColor" d="M12 2.5l2.94 6.1 6.56.8-4.84 4.6 1.24 6.6L12 17.4l-5.9 3.2 1.24-6.6L2.5 9.4l6.56-.8z" />
                </svg>
                <span className="restaurant-card__rating-count">({roundedReviewCount(reviewCountFor(restaurant))})</span>
              </span>
            )}
            {/* Toimitusaika takaisin arvion perään (käyttäjä 22.12.2026). */}
            {etaRange && !COMPACT_CARD && (
              <span className="restaurant-card__eta-text">{rating != null ? ' · ' : ''}{etaRange}</span>
            )}
          </div>
        ) : (
        <div className="restaurant-card__meta">
          {stats.map((stat, i) => (
            <span key={stat.key} className="restaurant-card__meta-item">
              {i > 0 && (
                <span className="restaurant-card__sep" aria-hidden="true">
                  ·
                </span>
              )}
              {stat}
            </span>
          ))}
        </div>
        )}

        {badge && badgeStyle !== 'sticker' && (
          <span className={`restaurant-card__offer restaurant-card__offer--${badge.variant ?? 'hot'}`}>
            {/* Pidempi kuvaus kortin alaosan pillerissä (käyttäjän pyyntö 3.11.2026),
                edessä prosentti-ikoni. */}
            {/* Ilman ikonia vaaleansinisenä pillerinä (käyttäjän mallikuva 8.11.2026). */}
            {/* Tarjouslappu (22.12.2026): iso prosentti, ohut viiva, ehto pienellä. */}
            {badge.amount ? (
              <>
                <strong className="restaurant-card__offer-amount">{badge.amount}</strong>
                <span className="restaurant-card__offer-detail">{badge.detail}</span>
              </>
            ) : (
              <span>{badge.text}</span>
            )}
          </span>
        )}
      </div>
    </Wrapper>
  )
}

export default RestaurantCard
