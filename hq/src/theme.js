import { useState } from 'react'

// Tumma tila (käyttäjä 29.12.2026). Valinta muistetaan tällä koneella, ja
// index.html asettaa sen jo ennen sivun piirtämistä, ettei sivu välähdä valkoisena.
const KEY = 'hq-dark'

export function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  function toggle() {
    const next = !dark
    if (next) document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
    try {
      localStorage.setItem(KEY, next ? '1' : '')
    } catch {
      // Selain ei salli tallennusta: tila vaihtuu silti tälle käynnille.
    }
    setDark(next)
  }
  return [dark, toggle]
}
