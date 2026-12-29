import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import 'maplibre-gl/dist/maplibre-gl.css'
import { colorMap, STYLE_URL } from './mapStyle.js'
import './CourierMap.css'

const LOCALE = { 'Map.Title': 'Kuskit kartalla', 'FullscreenControl.Enter': 'Avaa koko näytölle', 'FullscreenControl.Exit': 'Sulje koko näyttö', 'NavigationControl.ZoomIn': 'Lähennä', 'NavigationControl.ZoomOut': 'Loitonna', 'AttributionControl.ToggleAttribution': 'Näytä kartan tekijätiedot' }

// Oikealla on enemmän tilaa, koska nimi on pisteen oikealla puolella.
const FIT = { padding: { top: 70, bottom: 70, left: 40, right: 140 }, maxZoom: 14, animate: false }

function boundsOf(gl, key) {
  const bounds = new gl.LngLatBounds()
  JSON.parse(key).forEach(({ lng, lat }) => bounds.extend([lng, lat]))
  return bounds
}

// "Sanna Koivisto" on kartalla "Sanna K.", jotta nimet eivät mene päällekkäin.
function shortName(name) {
  const [first, ...rest] = name.split(' ')
  return rest.length ? `${first} ${rest.at(-1)[0]}.` : first
}

const isDark = () => document.documentElement.dataset.theme === 'dark'

// Ajossa olevat kuskit kartalla: pins [{ id, name, text, lat, lng }]. Nimestä pääsee
// kuskin sivulle. Kartta on ilmainen (MapLibre + OpenFreeMap): ei avainta eikä rajaa.
export default function CourierMap({ pins }) {
  const box = useRef(null)
  const navigate = useNavigate()
  const [view, setView] = useState(null)
  const [failed, setFailed] = useState(false)
  // Pinnit piirretään uudelleen vain, kun niiden tiedot oikeasti muuttuvat.
  const key = JSON.stringify(pins)
  const ids = pins.map((pin) => pin.id).join()
  // Kun kartan on siirtänyt itse, se pysyy paikallaan.
  const moved = useRef(false)
  const latest = useRef(key)
  latest.current = key

  useEffect(() => {
    let map = null
    let closed = false
    const paint = () => map?.setStyle(STYLE_URL, { transformStyle: (_previous, next) => colorMap(next, isDark()) })
    const theme = new MutationObserver(paint)
    // Karttakirjasto on iso, joten se ladataan vasta täällä.
    import('maplibre-gl')
      .then((module) => {
        if (closed) return
        const gl = module.default ?? module
        map = new gl.Map({ container: box.current, bounds: boundsOf(gl, latest.current), fitBoundsOptions: FIT, locale: LOCALE, attributionControl: { compact: true }, scrollZoom: false, dragRotate: false, pitchWithRotate: false, touchPitch: false })
        map.touchZoomRotate.disableRotation()
        map.addControl(new gl.NavigationControl({ showCompass: false }), 'bottom-right')
        // Koko näyttö (käyttäjä 29.12.2026): siellä rulla zoomaa, sivulla se vierittää sivua.
        const full = new gl.FullscreenControl()
        // Avatessa ja sulkiessa kaikki kuskit tulevat taas näkyviin.
        full.on('fullscreenstart', () => {
          map.scrollZoom.enable()
          moved.current = false
        })
        full.on('fullscreenend', () => {
          map.scrollZoom.disable()
          moved.current = false
        })
        map.addControl(full, 'top-right')
        map.on('movestart', ({ originalEvent }) => {
          if (originalEvent && originalEvent.type !== 'resize') moved.current = true
        })
        map.on('resize', () => !moved.current && map.fitBounds(boundsOf(gl, latest.current), FIT))
        // Tekijätiedot ovat pakolliset, mutta ne saa auki i-napista.
        map.once('idle', () => box.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
        paint()
        theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
        setView({ gl, map })
      })
      .catch(() => !closed && setFailed(true))
    return () => {
      closed = true
      theme.disconnect()
      map?.remove()
      setView(null)
    }
  }, [])

  // Kaikki kuskit näkyviin, kun joku tulee ajoon tai lopettaa. Kartta ei hypi, kun he liikkuvat.
  useEffect(() => {
    if (view && ids && !moved.current) view.map.fitBounds(boundsOf(view.gl, latest.current), FIT)
  }, [view, ids])

  useEffect(() => {
    if (!view) return undefined
    const markers = JSON.parse(key).map(({ id, name, text, lng, lat }) => {
      const link = document.createElement('a')
      link.className = 'pin'
      link.title = name
      link.href = `/kuskit/${id}`
      const label = document.createElement('span')
      const title = document.createElement('b')
      title.textContent = shortName(name)
      label.append(title, text)
      link.append(document.createElement('i'), label)
      link.addEventListener('click', (event) => {
        event.preventDefault()
        navigate(link.pathname)
      })
      // Pallon keskikohta osuu kuskin sijaintiin.
      return new view.gl.Marker({ element: link, anchor: 'left', offset: [-10, 0] }).setLngLat([lng, lat]).addTo(view.map)
    })
    return () => markers.forEach((marker) => marker.remove())
  }, [view, key, navigate])

  if (failed) return <p className="map map--failed">Kartta ei auennut. Tarkista nettiyhteys ja päivitä sivu.</p>
  return <div ref={box} className="map" />
}
