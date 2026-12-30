import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, X } from 'lucide-react'
import AdChat from './AdChat.jsx'
import './AdBar.css'

// Musta mainos puhelimen etusivulla ravintolarivien välissä (käyttäjä 30.12.2026,
// aiemmin näytön alareunassa, jossa on nyt BottomNav). Napautus avaa mainoksen koko
// näytölle ja rasti sulkee sen. Aihe on Bidropin idea: toimituksen hinta sovitaan
// kuljettajan kanssa, ja tarjoukset tulevat vasta maksun jälkeen.
function AdBar() {
  const [open, setOpen] = useState(false)
  const closeRef = useRef(null)

  function minimize() {
    setOpen(false)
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

  return (
    <>
      <button type="button" className="ad-inline" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="ad-inline__text">
          <strong>Sovi itse toimituksen hinta</strong>
          <span>Kuljettajat tarjoavat, sinä valitset</span>
        </span>
        <ChevronRight size={22} strokeWidth={2.2} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div className="ad-full" role="dialog" aria-modal="true" aria-labelledby="ad-full-title">
            <button type="button" className="ad-full__close" aria-label="Sulje mainos" ref={closeRef} onClick={minimize}>
              <X size={22} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <h2 id="ad-full-title" className="ad-full__title">
              Sovi itse toimituksen hinta
            </h2>
            <AdChat onBrowse={minimize} />
          </div>,
          document.body,
        )}
    </>
  )
}

export default AdBar
