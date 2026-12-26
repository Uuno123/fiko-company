import { useSyncExternalStore } from 'react'

// Käynnissä olevan tilauksen teksti etusivun alapalkkiin. ActiveOrderBubble
// tietää tilaukset ja julkaisee tekstin, AdBar näyttää sen mainoksen tilalla.
let current = null
const listeners = new Set()

export function setOrderBar(next) {
  if (current?.title === next?.title && current?.text === next?.text) return
  current = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useOrderBar() {
  return useSyncExternalStore(subscribe, () => current)
}
