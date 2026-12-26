import { useEffect, useRef, useState } from 'react'
import { reverseGeocode } from '../lib/geocode.js'
import { OUTSIDE_SERVICE_AREA_MESSAGE, SERVICE_AREA, isInServiceArea } from '../lib/deliveryAddress.js'
import { useMapView } from '../lib/mapView.js'

// Osoite haetaan vasta, kun kartta on pysähtynyt: jokainen haku kuluttaa
// ilmaisen osoitehaun päivärajaa.
const SETTLE_MS = 600

// Osoitteen valinta kartalta (käyttäjä 26.12.2026): neula pysyy kartan keskellä
// ja karttaa liikutetaan sen alla. initial = osoite, josta aloitetaan, tai null.
export default function AddressPinMap({ initial = null, onSave }) {
  const containerRef = useRef(null)
  const [address, setAddress] = useState(initial)
  const [status, setStatus] = useState(initial ? 'ready' : 'idle') // idle | loading | ready | error
  const [error, setError] = useState('')
  const map = useMapView(containerRef, {
    center: initial ?? SERVICE_AREA,
    zoom: initial ? 17 : 15.5,
    controls: false,
    gestures: 'greedy',
  })

  useEffect(() => {
    if (!map) return undefined
    let timer = null
    let request = 0
    const stop = map.onMoveEnd((point) => {
      clearTimeout(timer)
      const id = ++request
      setError('')
      if (!isInServiceArea(point)) {
        setStatus('error')
        setError(OUTSIDE_SERVICE_AREA_MESSAGE)
        return
      }
      setStatus('loading')
      timer = setTimeout(async () => {
        try {
          const found = await reverseGeocode(point.lat, point.lng)
          if (id !== request) return
          setAddress(found)
          setStatus('ready')
        } catch {
          if (id !== request) return
          setStatus('error')
          setError('Kohdalle ei löytynyt osoitetta. Siirrä neulaa hieman.')
        }
      }, SETTLE_MS)
    })
    return () => {
      request += 1
      clearTimeout(timer)
      stop()
    }
  }, [map])

  return (
    <div className="address-pin-map">
      <div className="address-pin-map__frame">
        <div ref={containerRef} className="address-pin-map__map" />
        <svg className="address-pin-map__pin" viewBox="0 0 32 42" aria-hidden="true">
          <path d="M16 41S30 27 30 15.5a14 14 0 1 0-28 0C2 27 16 41 16 41Z" fill="#111" />
          <circle cx="16" cy="15.5" r="5" fill="#fff" />
        </svg>
      </div>
      <p className={`address-pin-map__address${error ? ' is-error' : ''}`} role="status">
        {status === 'idle' && 'Siirrä karttaa, kunnes neula on oven kohdalla.'}
        {status === 'loading' && 'Haetaan osoitetta…'}
        {status === 'error' && error}
        {status === 'ready' && <strong>{address.full}</strong>}
      </p>
      <button
        type="button"
        className="location-modal__submit"
        disabled={status !== 'ready'}
        onClick={() => onSave(address)}
      >
        Tallenna osoite
      </button>
    </div>
  )
}
