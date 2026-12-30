import { useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import BottomSheet from './BottomSheet.jsx'
import DeliveryRouteMap from './DeliveryRouteMap.jsx'
import OrderModeSheet from './OrderModeSheet.jsx'
import { DELIVERY_PRICE_RANGE } from '../lib/delivery.js'
import { doorLine, formatDisplayAddress, formatPrice, headerName, splitAddress } from '../lib/format.js'
import './PhoneCheckout.css'

function Row({ label, value, right, missing = false, onClick }) {
  return (
    <button type="button" className="kassa__row" onClick={onClick}>
      <span className="kassa__row-text">
        <strong className={missing ? 'is-missing' : undefined}>{value}</strong>
        {label && <small>{label}</small>}
      </span>
      {right}
      <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}

function Field({ id, label, error, ...input }) {
  return (
    <div className="kassa__field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" aria-invalid={error ? true : undefined} {...input} />
      {error && <em role="alert">{error}</em>}
    </div>
  )
}

export function SumRow({ label, value, className }) {
  return (
    <div className={className}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

// Puhelimen kassa (käyttäjä 29.12.2026: samanlainen kuin kilpailijoilla, mutta ilman ikoneita):
// yläpalkki, kartta ja osiot Toimitustiedot, Tilauksesi, Maksu ja Yhteenveto. Rivit avaavat
// alhaalta ikkunan. Tila, tarkistukset ja maksaminen ovat Cart.jsx:ssä.
export default function PhoneCheckout({
  groups,
  group,
  onGroup,
  restaurant,
  closed,
  delivery,
  setDelivery,
  updateDelivery,
  addressNote,
  addressFieldsOpen,
  errors,
  payError,
  onAddress,
  pickupMinutes,
  pickupTime,
  setPickupTime,
  pickupSlots,
  renderPickupWheel,
  payMethods,
  payMethod,
  setPayMethod,
  promo,
  promoApplies,
  promoInput,
  setPromoInput,
  promoError,
  applyPromo,
  removePromo,
  subtotalCents,
  discountCents,
  serviceFeeCents,
  totalCents,
  distanceLabel,
  items,
  payButton,
  onClose,
}) {
  const [sheet, setSheet] = useState(null) // 'mode' | 'courier' | 'pickup' | 'pay' | 'promo'
  const isDelivery = delivery.method === 'delivery'
  const office = addressNote === 'Toimisto'
  const needsApartment = ['Kerrostalo', 'Rivitalo'].includes(addressNote) && !delivery.apartment.trim()
  const minutes = restaurant?.pickup_estimate_minutes ?? 15
  const times = { delivery: `${minutes + 10}–${minutes + 20} min`, pickup: `${pickupMinutes} min` }
  const method = payMethods.find((item) => item.key === payMethod) ?? payMethods[0]
  const hasDestination = Boolean(delivery.lat && delivery.lng)
  const hasRestaurant = Boolean(restaurant?.lat && restaurant?.lng)
  // Kartalla vain oma osoite, noudossa ravintola (käyttäjä 29.12.2026).
  const showMap = isDelivery ? hasDestination : hasRestaurant
  const place = splitAddress(formatDisplayAddress(restaurant?.address))
  const slots = sheet === 'pickup' ? pickupSlots(pickupMinutes) : []

  const title = isDelivery
    ? [delivery.street?.trim(), office ? '' : doorLine(delivery.staircase, delivery.apartment)].filter(Boolean).join(' ') ||
      'Lisää toimitusosoite'
    : place.street || group.restaurantName
  const subtitle = isDelivery
    ? [office && delivery.apartment, [delivery.postalCode, delivery.city].filter(Boolean).join(' ')].filter(Boolean).join(' · ')
    : group.restaurantName
  const courierNotes = delivery.notes.trim()
  const pickupClock = new Date(Date.now() + pickupMinutes * 60_000)
    .toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' })
    .replace(':', '.')

  const showContact = !delivery.name?.trim() || !delivery.phone?.trim() || errors.name || errors.phone
  // Kenttä pysyy näkyvissä kirjoittamisen ajan, vaikka se ei ole enää tyhjä.
  const [contactOpened, setContactOpened] = useState(false)

  return (
    <div className="kassa">
      <header className="kassa__top">
        <button type="button" className="kassa__close" aria-label="Sulje kassa" onClick={onClose}>
          <X size={22} strokeWidth={2} aria-hidden="true" />
        </button>
        <h1>
          Kassa
          <small>{headerName(group.restaurantName)}</small>
        </h1>
      </header>
      {showMap && (
        <div className="kassa__map">
          <DeliveryRouteMap
            restaurant={restaurant ?? {}}
            destination={isDelivery ? { lat: delivery.lat, lng: delivery.lng, address: delivery.address } : undefined}
            hideRestaurant={isDelivery}
            pickupOnly={!isDelivery}
            showEta={false}
          />
        </div>
      )}

      <div className="kassa__body">
        {errors.address && (
          <p className="kassa__error" role="alert">
            {errors.address}
          </p>
        )}

        {groups.length > 1 && (
          <div className="kassa__groups" role="tablist" aria-label="Tilattava ravintola">
            {groups.map((item) => (
              <button
                key={item.restaurantId}
                type="button"
                role="tab"
                aria-selected={item.restaurantId === group.restaurantId}
                onClick={() => onGroup(item.restaurantId)}
              >
                {headerName(item.restaurantName)}
              </button>
            ))}
          </div>
        )}

        {closed && <p className="kassa__error">{group.restaurantName} on juuri nyt kiinni, joten tilausta ei voi tehdä.</p>}

        {/* Osoitteesta puuttuu jotain, esim. talon numero kartalta valitussa kohdassa. */}
        {isDelivery && delivery.address && addressFieldsOpen && (
          <div className="kassa__fields">
            <Field id="delivery-street" label="Katuosoite" autoComplete="address-line1" placeholder="Esim. Metsurintie 27" value={delivery.street} onChange={updateDelivery('street')} error={errors.street} />
            <div className="kassa__pair">
              <Field id="delivery-postal-code" label="Postinumero" inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="70150" value={delivery.postalCode} onChange={updateDelivery('postalCode')} error={errors.postalCode} />
              <Field id="delivery-city" label="Kaupunki" autoComplete="address-level2" placeholder="Kuopio" value={delivery.city} onChange={updateDelivery('city')} error={errors.city} />
            </div>
          </div>
        )}

        {/* Nimi ja puhelin tulevat tililtä, kysytään vain puuttuvat. */}
        {(showContact || contactOpened) && (
          <div className="kassa__fields" onFocus={() => setContactOpened(true)}>
            <Field id="delivery-name" label="Nimi" autoComplete="name" placeholder="Etunimi Sukunimi" value={delivery.name} onChange={updateDelivery('name')} error={errors.name} />
            <Field id="delivery-phone" label="Puhelin (+358)" type="tel" autoComplete="tel" placeholder="40 123 4567" value={delivery.phone} onChange={updateDelivery('phone')} error={errors.phone} />
          </div>
        )}

        <section>
          <h2>{isDelivery ? 'Toimitustiedot' : 'Noutotiedot'}</h2>
          <Row label={isDelivery ? times.delivery : times.pickup} value={isDelivery ? 'Toimitus' : 'Nouto'} onClick={() => setSheet('mode')} />
          {isDelivery ? (
            <>
              <Row label={subtitle} value={title} missing={!delivery.address} onClick={onAddress} />
              <label className="kassa__row kassa__toggle">
                <strong>Jätä tilaus ovelle</strong>
                <input
                  type="checkbox"
                  role="switch"
                  checked={delivery.leaveAtDoor}
                  onChange={(e) => setDelivery((d) => ({ ...d, leaveAtDoor: e.target.checked }))}
                />
              </label>
              <Row
                label={courierNotes || 'Esim. ovikoodi tai kerros'}
                value={needsApartment ? 'Lisää asunnon numero' : 'Ohjeet kuljettajalle'}
                missing={needsApartment}
                onClick={() => setSheet('courier')}
              />
            </>
          ) : (
            <>
              <div className="kassa__row">
                <span className="kassa__row-text">
                  <strong>{title}</strong>
                  <small>{subtitle}</small>
                </span>
              </div>
              <Row
                label="Noutoaika"
                value={pickupTime === 'asap' ? `Heti kun valmis, noin ${pickupClock}` : `Ajastettu, klo ${pickupTime}`}
                onClick={() => setSheet('pickup')}
              />
            </>
          )}
        </section>

        <section className="kassa__items">
          <h2>Tilauksesi</h2>
          {items}
        </section>

        <section>
          <h2>Maksu</h2>
          <Row value={method.label} right={<span className="kassa__logos">{method.logos}</span>} onClick={() => setSheet('pay')} />
          {promo ? (
            <div className="kassa__row">
              <span className="kassa__row-text">
                <strong>{promoApplies ? promo.label : 'Voimassa vain noudossa'}</strong>
                <small>Tarjouskoodi {promo.code}</small>
              </span>
              <button type="button" className="kassa__link" onClick={removePromo}>
                Poista
              </button>
            </div>
          ) : (
            <Row value="Lisää tarjouskoodi" onClick={() => setSheet('promo')} />
          )}
        </section>

        <h2>Yhteenveto</h2>
        <dl className="kassa__sums">
          <SumRow label="Tuotteet" value={formatPrice(subtotalCents)} />
          {promoApplies && <SumRow label="Alennus" value={`−${formatPrice(discountCents)}`} className="is-discount" />}
          {serviceFeeCents > 0 && <SumRow label="Palvelumaksu" value={formatPrice(serviceFeeCents)} />}
          {/* Hinta sovitaan kuljettajan kanssa vasta maksun jälkeen. */}
          <SumRow label={isDelivery ? `Kuljetus${distanceLabel}` : 'Nouto'} value={isDelivery ? DELIVERY_PRICE_RANGE : formatPrice(0)} />
          <SumRow label="Yhteensä" value={formatPrice(totalCents)} className="is-total" />
        </dl>
        <p className="kassa__note">
          {isDelivery
            ? 'Sis. ALV. Kuljetus ei ole vielä summassa: sovit sen hinnan kuljettajan kanssa maksun jälkeen.'
            : 'Sis. ALV.'}
        </p>
      </div>

      <div className="kassa__bar">
        {payError && (
          <p className="kassa__error" role="alert">
            {payError}
          </p>
        )}
        {Object.keys(errors).length > 0 && <p className="kassa__error">Täydennä puuttuvat tiedot ennen maksamista.</p>}
        {payButton}
      </div>

      {sheet === 'mode' && (
        <OrderModeSheet times={times} onSelect={(value) => setDelivery((d) => ({ ...d, method: value }))} onClose={() => setSheet(null)} />
      )}
      {sheet && sheet !== 'mode' && (
        <BottomSheet compact key={sheet} onClose={() => setSheet(null)} labelledBy="kassa-sheet-title">
          {(close) => (
            <div className="kassa-sheet">
              <h2 id="kassa-sheet-title">
                {{ courier: 'Ohjeet kuljettajalle', pickup: 'Noutoaika', pay: 'Maksutapa', promo: 'Tarjouskoodi' }[sheet]}
              </h2>

              {sheet === 'courier' && (
                <>
                  <div className={office ? undefined : 'kassa__pair'}>
                    {!office && (
                      <Field id="delivery-staircase" label="Porras" placeholder="Esim. A" value={delivery.staircase} onChange={updateDelivery('staircase')} />
                    )}
                    <Field
                      id="delivery-apartment"
                      label={office ? 'Yritys' : 'Asunto'}
                      autoComplete="address-line2"
                      placeholder={office ? 'Yrityksen nimi' : 'Esim. 7'}
                      value={delivery.apartment}
                      onChange={updateDelivery('apartment')}
                    />
                  </div>
                  <div className="kassa__field">
                    <label htmlFor="delivery-notes">Lisätiedot</label>
                    <textarea id="delivery-notes" rows={2} placeholder="Esim. ovikoodi tai kerros" value={delivery.notes} onChange={updateDelivery('notes')} />
                  </div>
                </>
              )}

              {sheet === 'pickup' && (
                <>
                  <div className="kassa__radios" role="radiogroup" aria-labelledby="kassa-sheet-title">
                    <button type="button" role="radio" aria-checked={pickupTime === 'asap'} onClick={() => setPickupTime('asap')}>
                      Heti kun valmis
                      <i />
                    </button>
                    {slots.length > 0 && (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={pickupTime !== 'asap'}
                        onClick={() => pickupTime === 'asap' && setPickupTime(pickupSlots(pickupMinutes + 10)[0] ?? slots[0])}
                      >
                        Valitse aika
                        <i />
                      </button>
                    )}
                  </div>
                  {pickupTime !== 'asap' && slots.length > 0 && renderPickupWheel(slots)}
                </>
              )}

              {sheet === 'pay' && (
                <div className="kassa__radios" role="radiogroup" aria-labelledby="kassa-sheet-title">
                  {payMethods.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      role="radio"
                      aria-checked={item.key === payMethod}
                      onClick={() => {
                        setPayMethod(item.key)
                        close()
                      }}
                    >
                      {item.label}
                      <span className="kassa__logos">{item.logos}</span>
                      <i />
                    </button>
                  ))}
                </div>
              )}

              {sheet === 'promo' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    applyPromo(e)
                  }}
                >
                  {promo ? (
                    <p className="kassa__note">Koodi {promo.code} on käytössä.</p>
                  ) : (
                    <Field id="kassa-promo" label="Alennus- tai lahjakorttikoodi" autoComplete="off" autoFocus value={promoInput} onChange={(e) => setPromoInput(e.target.value)} error={promoError} />
                  )}
                  {!promo && (
                    <button type="submit" className="kassa-sheet__done" disabled={!promoInput.trim()}>
                      Käytä
                    </button>
                  )}
                </form>
              )}

              {sheet !== 'pay' && (sheet !== 'promo' || promo) && (
                <button type="button" className="kassa-sheet__done" onClick={close}>
                  Valmis
                </button>
              )}
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  )
}
