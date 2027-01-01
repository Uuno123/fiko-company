import { ChevronDown } from 'lucide-react'
import { openAddressPicker, useDeliveryAddress } from '../lib/deliveryAddress.js'
import { splitAddress } from '../lib/format.js'
import { useOrderMode } from '../lib/orderMode.js'
import './PhoneAddress.css'

// Puhelimen osoiterivi headerin alla: sama etusivulla ja muilla sivuilla.
// Napautus avaa osoiteikkunan.
// streetOnly: pääsivulla suuntanuoli, pieni "Tuodaan heti" ja sen alla katu (käyttäjä valitsi neljästä pinnistä 1.1.2027).
export default function PhoneAddress({ streetOnly = false }) {
  const address = useDeliveryAddress()
  const [orderMode] = useOrderMode()
  const { street, postalCode, city } = splitAddress(address?.full)
  const pickup = orderMode === 'pickup'

  const line = address ? street || address.label : pickup ? 'Kuopion keskusta' : 'Lisää toimitusosoite'
  // Ilman osoitettakin kaksi riviä, jottei rivi muuta korkeuttaan.
  const place = address ? [postalCode, city].filter(Boolean).join(' ') : 'Näet ravintolat lähelläsi'

  return (
    <button
      type="button"
      className={`phone-address${streetOnly ? ' phone-address--street' : ''}`}
      aria-haspopup="dialog"
      aria-label={address ? `Toimitusosoite: ${address.full}. Vaihda osoite` : 'Lisää toimitusosoite'}
      onClick={openAddressPicker}
    >
      {streetOnly && (
        <svg className="phone-address__arrow" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21.2 2.8 2.9 10.3c-1 .4-.9 1.8.1 2.1l7.1 1.9c.3.1.5.3.6.6l1.9 7.1c.3 1 1.7 1.1 2.1.1L22.2 3.8c.3-.6-.4-1.3-1-1Z" fill="currentColor" />
        </svg>
      )}
      <span className="phone-address__text">
        {streetOnly && <span className="phone-address__label">{pickup ? 'Nouto läheltä' : 'Tuodaan heti'}</span>}
        <span className="phone-address__street">
          <span>{line}</span>
          <ChevronDown size={16} strokeWidth={2.4} aria-hidden="true" />
        </span>
        {!streetOnly && (pickup || place) && <span className="phone-address__city">{pickup ? 'Nouto läheltä' : place}</span>}
      </span>
    </button>
  )
}
