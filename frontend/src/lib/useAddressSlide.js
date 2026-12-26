import { useEffect } from 'react'

// Osoiterivi liukuu piiloon alaspäin vieritettäessä ja takaisin logorivin
// alle, kun vieritetään ylös (käyttäjä 25.12.2026). Tila on luokkana
// html-elementissä eikä Reactissa, jottei koko sivu piirry uudelleen
// kesken liukuman. Pieni liike ei vaihda tilaa.
// Tyhjässä korissa (etusivulla ei enää, käyttäjä 27.12.2026); tyylit Cart.css (home-address-away).
export function useAddressSlide(rowRef, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined
    const root = document.documentElement
    const row = rowRef.current
    let height = 0
    let turnY = window.scrollY
    let lastY = window.scrollY
    let goingUp = false
    const measure = () => {
      height = row?.offsetHeight ?? 0
      root.style.setProperty('--home-address-h', `${height}px`)
    }
    function onScroll() {
      const y = Math.max(0, window.scrollY)
      if (y === lastY) return
      const up = y < lastY
      if (up !== goingUp) {
        goingUp = up
        turnY = lastY
      }
      lastY = y
      if (y <= height) root.classList.remove('home-address-away')
      else if (Math.abs(y - turnY) >= 10) root.classList.toggle('home-address-away', !up)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (row) observer.observe(row)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      root.classList.remove('home-address-away')
      root.style.removeProperty('--home-address-h')
    }
  }, [rowRef, enabled])
}
