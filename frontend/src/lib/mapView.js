import { useEffect, useState } from 'react'
import 'mapbox-gl/dist/mapbox-gl.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './mapView.css'
import { blockMapbox, isMapboxBlocked, mapboxToken, takeMapLoad } from './mapQuota.js'
import { tuneMapStyle } from './mapStyle.js'

// Yhteinen karttapohja osoitevalitsimelle, sijainnin tarkennukselle ja
// reittikartalle. Kaksi karttaa, sama rajapinta:
//   1. Mapbox Standard, sama kartta kuin kuljettajasovelluksessa (käyttäjän
//      valinta 29.12.2026). Vain, jos käyttörajaa on jäljellä (lib/mapQuota.js).
//   2. MapLibre + OpenFreeMap (lib/mapStyle.js): ilmainen, ei avainta eikä
//      käyttörajaa. Tähän vaihdetaan itsestään, kun raja on täynnä tai Mapbox
//      ei vastaa.
//
// Googlen osoitehaku (lib/geocode.js) jatkaa ennallaan. Googlen ETA-alueen
// ehdoista on poistettu kielto käyttää Googlen tietoja muiden kuin Googlen
// karttojen kanssa projekteilta, joiden laskutusosoite on ETA-alueella
// (Google sitoutui olemaan palauttamatta sitä 8.7.2035 asti).
//
// Rajapinta on sama kuin ennen, joten komponentit eivät muuttuneet:
//   onClick(handler) -> poista, onMoveStart(handler) -> poista, onMoveEnd(handler) -> poista,
//   setView(point, zoom), panTo(point), panBy(x, y),
//   fitBounds(points, padding, maxZoom), addPin(point, kind, title) -> { remove, move },
//   addDashedLine(points) -> { remove }, destroy()
//
// gestures:
//   'auto'   - sivun sisällä: yksi sormi / hiiri liikuttaa karttaa, mutta hiiren
//              rulla vierittää sivua eikä zoomaa karttaa
//   'greedy' - koko näytön ikkuna: myös rulla zoomaa
//   'none'   - pelkkä esikatselu
// Kahden sormen pakkoa ("Siirrä karttaa kahdella sormella") ei käytetä missään -
// Googlen kartassa se oli käyttäjästä ongelma tilauksen seurannassa.

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'

const LINE_COLOR = '#14150f'

const LOCALE = {
  'Map.Title': 'Kartta',
  'Marker.Title': 'Karttamerkki',
  'NavigationControl.ZoomIn': 'Lähennä',
  'NavigationControl.ZoomOut': 'Loitonna',
  'AttributionControl.ToggleAttribution': 'Näytä kartan tekijätiedot',
}

const PINS = {
  // Ravintola: sijainti-ikoni (käyttäjän pyyntö 10.11.2026, aiemmin auto).
  store: {
    size: 30,
    anchor: [15, 15],
    html: '<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg></span>',
  },
  dest: {
    size: 26,
    anchor: [13, 24],
    html: '<span><svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 18s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z"/><circle cx="10" cy="8" r="2.4" fill="#fff"/></svg></span>',
  },
  // Kuljettaja (kuljettaja-appin lähettämä sijainti, liikkuu kartalla).
  courier: {
    size: 34,
    anchor: [17, 17],
    html: '<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg></span>',
  },
}

// Karttakirjastot ovat isoja, joten ne ladataan vasta, kun ensimmäinen kartta
// tarvitaan. Etusivu ja ravintolasivut eivät lataa niitä turhaan.
let maplibrePromise = null
let mapboxPromise = null

function loadMapLibre() {
  maplibrePromise ??= import('maplibre-gl').then((mod) => mod.default ?? mod)
  return maplibrePromise
}

function loadMapbox() {
  mapboxPromise ??= import('mapbox-gl').then((mod) => mod.default ?? mod)
  return mapboxPromise
}

// Mapbox, jos sille saa luvan, muuten null.
async function allowedMapbox() {
  if (isMapboxBlocked()) return null
  try {
    const [mapboxgl, allowed] = await Promise.all([loadMapbox(), takeMapLoad()])
    return allowed ? mapboxgl : null
  } catch {
    blockMapbox()
    return null
  }
}

// Samat värit, paikat, 3D-talot ja kallistus kuin kuljettajasovelluksessa
// (käyttäjä 29.12.2026: "käytä 3d karttaa").
const PITCH = 50
const MAPBOX_OPTIONS = {
  style: 'mapbox://styles/mapbox/standard',
  config: {
    basemap: { theme: 'default', lightPreset: 'day', show3dObjects: true, showPointOfInterestLabels: true, showTransitLabels: false },
  },
  language: 'fi',
  projection: 'mercator',
  pitch: PITCH,
  attributionControl: false,
}

// Tekijätiedot ovat karttojen lisenssiehto, joten ne näkyvät aina, tiiviinä i-nappina.
const MAPLIBRE_OPTIONS = { attributionControl: { compact: true } }

// Kartat käyttävät järjestystä [lng, lat], ja koordinaatit voivat tulla
// tietokannasta merkkijonoina.
function lngLat(point) {
  return [Number(point.lng), Number(point.lat)]
}

let lineCounter = 0

// gl: mapbox-gl tai maplibre-gl, joiden rajapinta on lähes sama. onFail: Mapbox
// ei auennut (avain estetty, raja täynnä, ei yhteyttä). onReady: Mapbox aukesi.
function createView(gl, container, { center, zoom, maxZoom, controls, gestures }, { onReady, onFail } = {}) {
  const isMapbox = Boolean(onFail)
  const interactive = gestures !== 'none'
  const map = new gl.Map({
    ...(isMapbox ? { ...MAPBOX_OPTIONS, accessToken: mapboxToken } : MAPLIBRE_OPTIONS),
    container,
    center: lngLat(center),
    zoom,
    maxZoom,
    interactive,
    // Pohjoinen pysyy ylhäällä, eikä kallistusta voi muuttaa.
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    scrollZoom: gestures === 'greedy',
    locale: LOCALE,
  })
  let isDestroyed = false
  let styleReady = false
  map.once('style.load', () => {
    styleReady = true
    onReady?.()
  })
  if (isMapbox) {
    map.addControl(new gl.AttributionControl({ compact: true }), 'bottom-right')
    map.on('error', ({ error }) => {
      if (!styleReady || [401, 403, 429].includes(error?.status)) onFail()
    })
  } else {
    // Tyyli ladataan erikseen, jotta värit vaihtuvat ennen ensimmäistä piirtoa.
    map.setStyle(STYLE_URL, { transformStyle: (_previous, next) => tuneMapStyle(next) })
  }
  if (interactive) map.touchZoomRotate.disableRotation()
  if (controls) map.addControl(new gl.NavigationControl({ showCompass: false }), 'bottom-right')

  // Tiivis tekijätietonappi alkaa MapLibressa auki (ja sulkeutuu vasta karttaa
  // vedettäessä), jolloin pitkä teksti peitti kartan alareunan. Suljetaan se
  // heti - tiedot saa auki i-napista.
  function collapseAttribution() {
    container.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact')?.classList.remove('maplibregl-compact-show')
  }
  map.once('load', collapseAttribution)
  map.once('idle', collapseAttribution)

  // Viivat ovat karttatyylin tasoja, joten ne voi lisätä vasta kun tyyli on ladattu.
  function whenStyleReady(callback) {
    if (styleReady) callback()
    else map.once('style.load', callback)
  }

  return {
    onClick(handler) {
      const listener = (e) => handler({ lat: e.lngLat.lat, lng: e.lngLat.lng })
      map.on('click', listener)
      return () => map.off('click', listener)
    },
    onMoveStart(handler) {
      map.on('movestart', handler)
      return () => map.off('movestart', handler)
    },
    onMoveEnd(handler) {
      const listener = () => {
        const { lat, lng } = map.getCenter()
        handler({ lat, lng })
      }
      map.on('moveend', listener)
      return () => map.off('moveend', listener)
    },
    setView(point, nextZoom) {
      map.jumpTo({ center: lngLat(point), zoom: nextZoom })
    },
    panTo(point) {
      map.panTo(lngLat(point))
    },
    panBy(x, y) {
      map.panBy([x, y], { animate: false })
    },
    fitBounds(points, padding, nextMaxZoom) {
      const bounds = new gl.LngLatBounds()
      points.forEach((point) => bounds.extend(lngLat(point)))
      map.fitBounds(bounds, { padding, maxZoom: nextMaxZoom, animate: false, ...(isMapbox && { pitch: PITCH }) })
    },
    addPin(point, kind, title) {
      const pin = PINS[kind]
      const element = document.createElement('div')
      element.className = `map-pin map-pin--${kind}`
      element.innerHTML = pin.html
      element.style.width = `${pin.size}px`
      element.style.height = `${pin.size}px`
      if (title) element.title = title
      // anchor top-left + negatiivinen siirto: merkin kärki (pin.anchor) osuu pisteeseen.
      const marker = new gl.Marker({ element, anchor: 'top-left', offset: [-pin.anchor[0], -pin.anchor[1]] })
        .setLngLat(lngLat(point))
        .addTo(map)
      return { remove: () => marker.remove(), move: (next) => marker.setLngLat(lngLat(next)) }
    },
    addDashedLine(points) {
      const id = `delivo-line-${++lineCounter}`
      let removed = false
      whenStyleReady(() => {
        if (removed) return
        map.addSource(id, {
          type: 'geojson',
          data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: points.map(lngLat) } },
        })
        // Katkoviiva viivan leveyden kerrannaisina: 3 px viiva -> 6 px viiva, 8 px väli.
        map.addLayer({
          id,
          type: 'line',
          source: id,
          // Mapboxissa viiva kulkee katujen päällä ja nimien alla.
          ...(isMapbox && { slot: 'middle' }),
          paint: { 'line-color': LINE_COLOR, 'line-width': 3, 'line-opacity': 0.55, 'line-dasharray': [2, 2.7] },
        })
      })
      return {
        remove() {
          removed = true
          try {
            if (map.getLayer(id)) map.removeLayer(id)
            if (map.getSource(id)) map.removeSource(id)
          } catch {
            // Kartta purettiin jo (komponentti poistui) - poistettavaa ei ole.
          }
        },
      }
    },
    // Voi kutsua kahdesti.
    destroy() {
      if (!isDestroyed) map.remove()
      isDestroyed = true
    },
  }
}

// Luo kartan containerRef-elementtiin ja palauttaa sen rajapinnan, tai null
// kun kartta ei ole vielä valmis (kirjasto latautuu). Asetukset luetaan vain
// luonnissa.
export function useMapView(containerRef, { center, zoom, maxZoom = 18, controls = true, gestures = 'auto' }) {
  const [mapView, setMapView] = useState(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    let cancelled = false
    let created = null
    let isShown = false
    let isReplaced = false

    const options = { center, zoom, maxZoom, controls, gestures }
    const report = (err) => console.error('[delivo] Kartan lataus epäonnistui:', err)

    async function openFreeMap() {
      const maplibregl = await loadMapLibre()
      if (cancelled) return
      created = createView(maplibregl, container, options)
      setMapView(created)
    }

    // Mapbox ei auennut: tilalle ilmainen kartta.
    function replaceMapbox() {
      if (cancelled || isReplaced) return
      isReplaced = true
      blockMapbox()
      // Käytössä oleva kartta puretaan vasta alla, kun merkit on poistettu siitä.
      if (!isShown) created?.destroy()
      created = null
      setMapView(null)
      openFreeMap().catch(report)
    }

    async function open() {
      const mapboxgl = await allowedMapbox()
      if (cancelled) return
      if (!mapboxgl) {
        await openFreeMap()
        return
      }
      try {
        // Merkit lisätään vasta, kun Mapbox on auennut: muuten ne menisivät karttaan,
        // joka vaihdetaan pois.
        created = createView(mapboxgl, container, options, {
          onReady() {
            if (cancelled || isReplaced) return
            isShown = true
            setMapView(created)
          },
          onFail: replaceMapbox,
        })
      } catch {
        replaceMapbox()
      }
    }

    // Kartta avataan vasta, kun sen paikka näkyy: piilossa oleva (tietokoneen kassa)
    // kuluttaisi käyttörajaa turhaan.
    const visible = new ResizeObserver(() => {
      if (!container.clientWidth) return
      visible.disconnect()
      open().catch(report)
    })
    visible.observe(container)

    return () => {
      cancelled = true
      visible.disconnect()
      created?.destroy()
      setMapView(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Vaihdettu kartta puretaan, kun komponentti on lakannut käyttämästä sitä.
  useEffect(() => () => mapView?.destroy(), [mapView])

  return mapView
}
