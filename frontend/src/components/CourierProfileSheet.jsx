import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Star } from 'lucide-react'
import BottomSheet from './BottomSheet.jsx'
import { CourierAvatar } from './CourierAvatar.jsx'
import { formatPrice } from '../lib/format.js'
import { VEHICLE_LABELS, fetchBidCourierProfile } from '../lib/deliveryBids.js'
import { formatReviewStars, formatStars } from '../lib/score.js'
import './CourierProfileSheet.css'

// Arvion ikä lyhyesti: tänään, eilen, 3 pv sitten, 2 vk sitten tai päivämäärä.
function timeAgo(value) {
  const days = Math.floor((Date.now() - Date.parse(value)) / 86_400_000)
  if (days <= 0) return 'Tänään'
  if (days === 1) return 'Eilen'
  if (days < 7) return `${days} pv sitten`
  if (days < 35) return `${Math.floor(days / 7)} vk sitten`
  return new Date(value).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric', year: 'numeric' })
}

// Kuljettajan koko profiili, kun asiakas napauttaa tarjousta (käyttäjän pyyntö
// 24.10.2026, rivit ohuin viivoin 29.12.2026): arvio ja jakauma, kulkuneuvo,
// matka, toimitukset, hinta ja uusimmat kirjoitetut arviot. Alhaalla hyväksyntä.
// Puhelimella alhaalta liukuva paneeli, työpöydällä keskitetty ikkuna.
// Tiedot tulevat bid_courier_profile-funktiosta (0063); ennen sitä näkyy se,
// mitä tarjouksessa on (kuva, arvio, määrä).
export default function CourierProfileSheet({ bid, distance, disabled, onAccept, onClose, loadProfile = fetchBidCourierProfile }) {
  const [profile, setProfile] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadProfile(bid.id).then(
      (data) => {
        if (cancelled) return
        if (data) setProfile(data)
        else setFailed(true)
      },
      () => !cancelled && setFailed(true),
    )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bid.id])

  const rating = profile?.rating ?? bid.courier_rating
  const count = profile?.review_count ?? bid.courier_review_count ?? 0
  const hasRating = count > 0 && rating != null
  const distribution = profile?.distribution ?? {}
  const reviews = profile?.reviews ?? []

  // Portaalilla koko sivun päälle: muuten seurannan sulkunappi jäi paneelin
  // päälle (siisti profiili 12.11.2026). compact: sisällön korkuinen paneeli.
  const photo = profile?.photo_path ?? bid.courier_photo_path
  const facts = [
    ['Arvio', hasRating ? `${formatStars(rating)} (${count})` : 'Uusi kuljettaja'],
    ['Kulkuneuvo', VEHICLE_LABELS[bid.vehicle]],
    ['Matka ravintolaan', distance],
    ['Toimituksia', profile?.deliveries],
    ['Kuljetus', formatPrice(bid.price_cents)],
  ].filter(([, value]) => value != null && value !== '')

  return createPortal(
    <BottomSheet
      compact
      onClose={onClose}
      labelledBy="courier-profile-title"
      footer={
        // Hyväksynnän jälkeen (seuranta) profiili on vain katseltavaksi.
        onAccept && (
          <button type="button" className="courier-profile__accept" disabled={disabled} onClick={() => onAccept(bid)}>
            {disabled ? 'Hetki…' : `Hyväksy ${formatPrice(bid.price_cents)}`}
          </button>
        )
      }
    >
      <div className="courier-profile">
        <header className="courier-profile__head">
          <h2 id="courier-profile-title">{bid.courier_name}</h2>
          {photo && <CourierAvatar name={bid.courier_name} photoPath={photo} vehicle={bid.vehicle} />}
        </header>

        <dl className="courier-profile__facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        <section className="courier-profile__reviews" aria-labelledby="courier-profile-reviews">
          <h3 id="courier-profile-reviews">Arviot</h3>
          {profile?.distribution && hasRating && (
            <ul className="courier-profile__bars" aria-label="Arvioiden jakauma">
              {[5, 4, 3, 2, 1].map((stars) => {
                const n = distribution[stars] ?? 0
                return (
                  <li key={stars} aria-label={`${stars} / 5: ${n}`}>
                    <span>{stars}</span>
                    <span className="courier-profile__bar">
                      <span style={{ width: `${(n / count) * 100}%` }} />
                    </span>
                    <span>{n}</span>
                  </li>
                )
              })}
            </ul>
          )}
          {!profile && !failed ? (
            <p className="courier-profile__muted">Ladataan…</p>
          ) : reviews.length ? (
            <ul>
              {reviews.map((review) => (
                <li key={review.created_at} className="courier-profile__review">
                  <span>
                    <b>
                      <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                      {formatReviewStars(review.stars)}
                    </b>
                    <time dateTime={review.created_at}>{timeAgo(review.created_at)}</time>
                  </span>
                  <p>{review.comment}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="courier-profile__muted">
              {failed ? 'Arvioita ei saatu ladattua.' : hasRating ? 'Ei vielä kirjoitettuja arvioita.' : 'Ei vielä arvioita.'}
            </p>
          )}
        </section>
      </div>
    </BottomSheet>,
    document.body,
  )
}
