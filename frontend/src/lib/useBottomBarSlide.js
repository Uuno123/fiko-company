import { useEffect } from 'react'

// Musta alapalkki (mainos tai käynnissä oleva tilaus) on poissa, kun sivu
// liikkuu, ja palaa, kun sivu on paikallaan (käyttäjä 27.12.2026). Tila on
// luokkana html-elementissä kuten osoiterivillä (useAddressSlide.js), tyylit
// AdBar.css (bottom-bar-away).
const STILL_MS = 350

export function useBottomBarSlide(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined
    const root = document.documentElement
    let restY = window.scrollY
    let timer = null
    function onScroll() {
      // Muutaman pikselin nytkähdys ei piilota palkkia.
      if (Math.abs(window.scrollY - restY) > 4) root.classList.add('bottom-bar-away')
      clearTimeout(timer)
      timer = setTimeout(() => {
        restY = window.scrollY
        root.classList.remove('bottom-bar-away')
      }, STILL_MS)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      root.classList.remove('bottom-bar-away')
    }
  }, [enabled])
}
