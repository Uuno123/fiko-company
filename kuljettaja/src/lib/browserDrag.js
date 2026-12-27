import { Platform } from 'react-native'

// Selaimen omat erikoisuudet vedossa. Puhelimessa järjestelmä hoitaa nämä.
const inBrowser = Platform.OS === 'web'

// Kartta on omassa kehyksessään ja nappaisi hiiren itselleen kesken vedon.
export function letDragPassMap() {
  if (!inBrowser) return
  const frames = [...document.querySelectorAll('iframe')]
  const set = (value) => frames.forEach((frame) => (frame.style.pointerEvents = value))
  const release = () => {
    set('')
    window.removeEventListener('pointerup', release, true)
    window.removeEventListener('pointercancel', release, true)
  }
  set('none')
  window.addEventListener('pointerup', release, true)
  window.addEventListener('pointercancel', release, true)
}

// Vedon jälkeen tulee vielä klikkaus, joka painaisi sormen alla olevaa nappia.
export function ignoreNextClick() {
  if (!inBrowser) return
  const stop = (event) => {
    event.stopPropagation()
    event.preventDefault()
  }
  window.addEventListener('click', stop, true)
  setTimeout(() => window.removeEventListener('click', stop, true), 0)
}
