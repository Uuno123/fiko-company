import { ChevronDown } from 'lucide-react'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { splitAddress } from '../lib/format.js'
import { useOrderMode } from '../lib/orderMode.js'
import './PhoneAddress.css'

// Puhelimen osoiterivi headerin alla: sama etusivulla ja muilla sivuilla.
// Napautus avaa osoiteikkunan.
export default function PhoneAddress() {
  const address = useDeliveryAddress()
  const [orderMode] = useOrderMode()
  const { street, postalCode, city } = splitAddress(address?.full)
  const pickup = orderMode === 'pickup'

  const line = address ? street || address.label : pickup ? 'Kuopion keskusta' : 'Lisää toimitusosoite'
  const place = [postalCode, city].filter(Boolean).join(' ')

  return (
    <button
      type="button"
      className="phone-address"
      aria-haspopup="dialog"
      aria-label={address ? `Toimitusosoite: ${address.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
      onClick={openAddressPicker}
    >
      {/* Täytetty neula: ohut ääriviivaneula ei kelvannut (käyttäjä 31.12.2026). */}
      <svg className="phone-address__pin" viewBox="0 0 20 24" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M10 0C4.5 0 0 4.4 0 9.9c0 6.6 7.2 12.6 9.2 14a1.4 1.4 0 0 0 1.6 0c2-1.4 9.2-7.4 9.2-14C20 4.4 15.5 0 10 0Zm0 13.6a3.7 3.7 0 1 1 0-7.4 3.7 3.7 0 0 1 0 7.4Z"
        />
      </svg>
      <span className="phone-address__text">
        <span className="phone-address__street">
          <span>{line}</span>
          <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
        </span>
        {(pickup || place) && <span className="phone-address__city">{pickup ? 'Nouto läheltä' : place}</span>}
      </span>
    </button>
  )
}
