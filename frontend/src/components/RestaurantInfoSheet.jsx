import BottomSheet from './BottomSheet.jsx'
import { formatDisplayAddress, formatPrice, headerName } from '../lib/format.js'
import { serviceFeeFor } from '../lib/delivery.js'
import './RestaurantInfoSheet.css'

const DAYS = [
  ['mon', 'Maanantai'],
  ['tue', 'Tiistai'],
  ['wed', 'Keskiviikko'],
  ['thu', 'Torstai'],
  ['fri', 'Perjantai'],
  ['sat', 'Lauantai'],
  ['sun', 'Sunnuntai'],
]

function hoursText(hours) {
  if (!hours) return 'Ei tiedossa'
  if (hours.closed || !hours.open || !hours.close) return 'Suljettu'
  return `${hours.open}–${hours.close}`.replaceAll(':', '.')
}

// Ravintolan tiedot (käyttäjä 27.12.2026): osoite, viikon aukioloajat ja
// tilaamisen ehdot. Vain tietokannassa olevat tiedot, puuttuvat jätetään pois.
function RestaurantInfoSheet({ restaurant, times, onClose }) {
  const today = DAYS[(new Date().getDay() + 6) % 7][0]
  const facts = [
    ['Osoite', restaurant.address && formatDisplayAddress(restaurant.address)],
    ['Keittiö', restaurant.category],
    ['Yritys', restaurant.company_name],
    ['Y-tunnus', restaurant.business_id],
  ].filter(([, value]) => value)

  return (
    <BottomSheet compact onClose={onClose} labelledBy="restaurant-facts-title">
      <div className="restaurant-facts">
        <h2 id="restaurant-facts-title">{headerName(restaurant.name)}</h2>
        <dl>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>

        {restaurant.opening_hours && (
          <>
            <h3>Aukioloajat</h3>
            <dl className="restaurant-facts__hours">
              {DAYS.map(([key, label]) => (
                <div key={key} className={key === today ? 'is-today' : undefined}>
                  <dt>{label}</dt>
                  <dd>{hoursText(restaurant.opening_hours[key])}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <h3>Toimitus ja nouto</h3>
        <p>
          {times.delivery && <strong>Toimitus noin {times.delivery}. </strong>}
          {restaurant.free_delivery
            ? 'Toimitus on ilmainen.'
            : 'Kuljettajat tarjoavat hinnan maksun jälkeen, ja sinä päätät, minkä tarjouksen hyväksyt.'}{' '}
          Palvelumaksu {formatPrice(serviceFeeFor('delivery'))} tilaukselta.
        </p>
        <p>
          {times.pickup && <strong>Nouto noin {times.pickup}. </strong>}
          Haet tilauksen itse ravintolasta. Ei kuljetus- eikä palvelumaksua.
        </p>
      </div>
    </BottomSheet>
  )
}

export default RestaurantInfoSheet
