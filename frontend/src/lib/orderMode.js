import { useEffect, useState } from 'react'

// Toimitus vai nouto: etusivun "Toimitus ⌄" -valinta (käyttäjän pyyntö 3.11.2026).
// Valinta muistetaan selaimessa ja kassa (Cart.jsx) aloittaa sillä tavalla.
const STORAGE_KEY = 'delivo-order-mode'

// note: lyhyt selitys valintapaneelissa (käyttäjän pyyntö 3.11.2026: persoonaa).
export const ORDER_MODES = [
  { value: 'delivery', label: 'Toimitus', note: 'Kuljettaja tuo ovelle, sinä päätät hinnan' },
  { value: 'pickup', label: 'Nouto', note: 'Haet itse ravintolasta, ei kuljetusmaksua' },
]

export function getOrderMode() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'pickup' ? 'pickup' : 'delivery'
  } catch {
    return 'delivery'
  }
}

export function saveOrderMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode === 'pickup' ? 'pickup' : 'delivery')
  } catch {
    // Selaimen tallennus estetty: valinta pätee vain tämän käynnin ajan.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: mode === 'pickup' ? 'pickup' : 'delivery' }))
}

// Sama valinta kaikkialla sivulla (header, osoiterivi, lista): muutos
// ilmoitetaan tapahtumalla, jota hook kuuntelee (käyttäjä 23.12.2026).
const CHANGE_EVENT = 'bidrop-order-mode'

// KOKEILU (käyttäjä 30.12.2026): puhelimenkin osoiterivi ilman Toimitus/Nouto-
// nappia. Takaisin: true.
export const SHOW_MODE_CHOICE = false

// Tietokoneella ei ole Toimitus/Nouto-valintaa selaussivuilla (käyttäjä
// 29.12.2026), kokeilussa ei puhelimellakaan: etusivu ja listat palauttavat
// toimituksen. Nouto valitaan kassalla.
export function useDeliveryOnDesktop() {
  useEffect(() => {
    if (SHOW_MODE_CHOICE && !window.matchMedia('(min-width: 781px)').matches) return
    if (getOrderMode() === 'pickup') saveOrderMode('delivery')
  }, [])
}

export function useOrderMode() {
  const [mode, setMode] = useState(getOrderMode)
  useEffect(() => {
    const update = (event) => setMode(event.detail)
    window.addEventListener(CHANGE_EVENT, update)
    return () => window.removeEventListener(CHANGE_EVENT, update)
  }, [])
  return [mode, saveOrderMode]
}
