import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import './AuthFullscreen.css'

// Kirjautuminen puhelimella koko näytön näkymänä (käyttäjän valinta 22.12.2026):
// näppäimistö, koodivaihe ja automaattitäyttö toimivat varmemmin kuin liukuvassa
// paneelissa. Taustalla pysyy sivu, jolta tultiin; puhelimen takaisin-ele palaa sinne
// (nuoli poistettu käyttäjän pyynnöstä 22.12.2026).
export default function AuthFullscreen({ onClose, children }) {
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // Portaali bodyyn, ettei mikään vanhempi (transform) rajaa näkymää.
  return createPortal(
    <div className="auth-fullscreen" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="auth-fullscreen__body">{children}</div>
    </div>,
    document.body,
  )
}
