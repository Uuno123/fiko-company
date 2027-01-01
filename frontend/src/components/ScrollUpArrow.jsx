import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronUp } from 'lucide-react'
import './ScrollUpArrow.css'

// Pyöreä nuoli puhelimen oikeassa alakulmassa (käyttäjän mallikuva 1.1.2027): näkyy, kun
// "Kaikki ravintolat" -lista (targetRef) on noussut näytön yläpuoliskolle, ja vie sivun alkuun.
export default function ScrollUpArrow({ targetRef }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const update = () => {
      const top = targetRef.current?.getBoundingClientRect().top ?? Infinity
      // Suodatettu lista alkaa heti ylhäältä: silloin nappi vasta reilun puolen näytön jälkeen.
      setVisible(top < window.innerHeight * 0.5 && window.scrollY > window.innerHeight * 0.6)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [targetRef])

  const toTop = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return createPortal(
    <button type="button" className={`scroll-up-arrow${visible ? ' is-visible' : ''}`} aria-label="Takaisin ylös" onClick={toTop}>
      <ChevronUp size={24} strokeWidth={2.4} aria-hidden="true" />
    </button>,
    document.body,
  )
}
