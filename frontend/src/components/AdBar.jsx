import { useEffect, useRef, useState } from 'react'
import { ChevronUp, X } from 'lucide-react'
import { CONSENT_CHANGED_EVENT, getCookieConsent } from '../lib/cookieConsent.js'
import { useOrderBar } from '../lib/orderBar.js'
import { OPEN_TRACKING_EVENT } from './ActiveOrderBubble.jsx'
import AdChat from './AdChat.jsx'
import './AdBar.css'

// Musta mainospalkki puhelimen alareunassa (käyttäjä 25.12.2026): nuoli tai
// palkki avaa mainoksen koko näytölle. Rasti pienentää sen takaisin palkiksi,
// ja palkin saa pois vain pyyhkäisemällä alas (näppäimistöllä Esc). Poistettu
// palkki palaa, kun sivu ladataan uudelleen. Aihe on Bidropin idea: toimituksen hinta
// sovitaan kuljettajan kanssa, ja tarjoukset tulevat vasta maksun jälkeen.
const SWIPE_PX = 28

// Muistissa vain sivun latauksen ajan: palkki ei palaa kesken selailun, kun
// etusivulle tullaan takaisin ravintolasta.
let removed = false

function AdBar() {
  const orderBar = useOrderBar()
  const [visible, setVisible] = useState(() => !removed)
  const [open, setOpen] = useState(false)
  // Evästevalinta ensin: molemmat ovat näytön alareunassa.
  const [consented, setConsented] = useState(() => Boolean(getCookieConsent()))
  const closeRef = useRef(null)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startRef = useRef(null)
  const movedRef = useRef(false)

  useEffect(() => {
    const update = () => setConsented(true)
    window.addEventListener(CONSENT_CHANGED_EVENT, update)
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, update)
  }, [])

  function minimize() {
    setOpen(false)
  }

  function remove() {
    removed = true
    setVisible(false)
  }

  function onPointerDown(e) {
    startRef.current = e.clientY
    movedRef.current = false
    setDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e) {
    if (startRef.current == null) return
    const delta = e.clientY - startRef.current
    if (Math.abs(delta) > 6) movedRef.current = true
    setDragY(Math.max(0, delta))
  }

  function onPointerEnd(e) {
    if (startRef.current == null) return
    const delta = e.clientY - startRef.current
    startRef.current = null
    setDragging(false)
    setDragY(0)
    if (e.type === 'pointercancel') return
    if (delta > SWIPE_PX) remove()
    else if (delta < -SWIPE_PX) setOpen(true)
  }

  // Pyyhkäisyn jälkeinen klikkaus ei saa avata mainosta.
  function onBarClick() {
    if (movedRef.current) movedRef.current = false
    else setOpen(true)
  }

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === 'Escape') minimize()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Tilaus käynnissä: palkki kertoo tilauksen tilan ja avaa seurannan mainoksen
  // sijaan (käyttäjä 26.12.2026). Tätä ei voi pyyhkäistä pois.
  if (orderBar && consented && !open) {
    return (
      <button
        type="button"
        className="ad-bar ad-bar--order"
        aria-haspopup="dialog"
        onClick={() => window.dispatchEvent(new Event(OPEN_TRACKING_EVENT))}
      >
        <span className="ad-bar__text">
          <strong>{orderBar.title}</strong>
          <span>{orderBar.text}</span>
        </span>
        <span className="ad-bar__arrow" aria-hidden="true">
          <ChevronUp size={22} strokeWidth={2.2} />
        </span>
      </button>
    )
  }

  if (!visible || !consented) return null

  if (!open) {
    return (
      <button
        type="button"
        className="ad-bar"
        aria-label="Avaa mainos: sovi itse toimituksen hinta"
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined, transition: dragging ? 'none' : undefined }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClick={onBarClick}
        onKeyDown={(e) => {
          if (e.key === 'Escape') remove()
        }}
      >
        <span className="ad-bar__text">
          <strong>Sovi itse toimituksen hinta</strong>
          <span>Kuljettajat tarjoavat, sinä valitset</span>
        </span>
        <span className="ad-bar__arrow" aria-hidden="true">
          <ChevronUp size={22} strokeWidth={2.2} />
        </span>
      </button>
    )
  }

  return (
    <div className="ad-full" role="dialog" aria-modal="true" aria-labelledby="ad-full-title">
      <button type="button" className="ad-full__close" aria-label="Pienennä mainos" ref={closeRef} onClick={minimize}>
        <X size={22} strokeWidth={2.2} aria-hidden="true" />
      </button>
      <h2 id="ad-full-title" className="ad-full__title">
        Sovi itse toimituksen hinta
      </h2>
      <AdChat onBrowse={minimize} />
    </div>
  )
}

export default AdBar
