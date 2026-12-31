import { ChevronDown } from 'lucide-react'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { formatDisplayAddress, splitAddress } from '../lib/format.js'
import { useHomeClassic, useHomeEarlier } from '../lib/homeTrial.js'
import { useOrderMode } from '../lib/orderMode.js'
import './PhoneAddress.css'

// Puhelimen osoiterivi headerin alla: sama etusivulla ja muilla sivuilla.
// Napautus avaa osoiteikkunan. Ei punaista pinniä missään (käyttäjä 31.12.2026); musta vain versioissa /kokeilu2 ja /kokeilu3.
export default function PhoneAddress() {
  const address = useDeliveryAddress()
  const classic = useHomeClassic()
  // Versio /kokeilu3: koko osoite yhdellä rivillä.
  const oneLine = useHomeEarlier()
  const [orderMode] = useOrderMode()
  const { street, postalCode, city } = splitAddress(address?.full)
  const pickup = orderMode === 'pickup'

  const line = address && oneLine ? formatDisplayAddress(address.full) || address.label : address ? street || address.label : pickup ? 'Kuopion keskusta' : 'Lisää toimitusosoite'
  // Ilman osoitettakin kaksi riviä, jottei rivi muuta korkeuttaan.
  const place = address ? [postalCode, city].filter(Boolean).join(' ') : 'Näet ravintolat lähelläsi'

  return (
    <button
      type="button"
      className="phone-address"
      aria-haspopup="dialog"
      aria-label={address ? `Toimitusosoite: ${address.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
      onClick={openAddressPicker}
    >
      {/* Täytetty neula: ohut ääriviivaneula ei kelvannut (käyttäjä 31.12.2026). */}
      {classic && (
        <svg className="phone-address__pin" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.3 7.3 11.9a1 1 0 0 0 1.4 0C13.4 21.3 20 15.4 20 10a8 8 0 0 0-8-8Z"
            fill="currentColor"
          />
          <circle cx="12" cy="10" r="3" fill="#fff" />
        </svg>
      )}
      <span className="phone-address__text">
        <span className="phone-address__street">
          <span>{line}</span>
          <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
        </span>
        {!oneLine && (pickup || place) && <span className="phone-address__city">{pickup ? 'Nouto läheltä' : place}</span>}
      </span>
    </button>
  )
}
