import { useEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import './BackToTop.css'

// "Palaa ylös" puhelimella (käyttäjä 29.12.2026): nappi tulee, kun lista on
// selattu loppuun ja vieritys pysähtyy. Paikka sivulla on listan lopussa juuri
// ennen alatunnistetta, ja siitä komponentti tietää, missä loppu on.
const STOP_MS = 350
// Nappi ei osu listan omaan "Näytä lisää" -nappiin.
const CLEAR_PX = 80

export default function BackToTop() {
  const endRef = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    let timer
    const atEnd = () =>
      window.scrollY > window.innerHeight && endRef.current?.getBoundingClientRect().top <= window.innerHeight - CLEAR_PX
    const onScroll = () => {
      clearTimeout(timer)
      // Pois heti, kun lopusta lähdetään; esiin vasta, kun vieritys pysähtyy.
      if (!atEnd()) setShown(false)
      else timer = setTimeout(() => setShown(atEnd()), STOP_MS)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  function goUp() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <>
      <span ref={endRef} aria-hidden="true" />
      {shown && (
        <button type="button" className="back-to-top" onClick={goUp}>
          <ArrowUp size={18} strokeWidth={2.4} aria-hidden="true" />
          Palaa ylös
        </button>
      )}
    </>
  )
}
