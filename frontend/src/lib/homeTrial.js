import { useLocation } from 'react-router-dom'

// Puhelimen etusivun kokeiluversiot omissa osoitteissaan:
// - /kokeilu: kuten pääsivu, mutta ravintolat pieninä neliökortteina (käyttäjä 1.1.2027).
// - /kokeilu2: kuten pääsivu, mutta ruokakategoriat piirroksina (MainCategories) eikä tekstipillereinä.
// - /kokeilu3: molemmat, neliökortit ja piirroskategoriat.
// Aiemmat versiot /kokeilu, /kokeilu2 ja /kokeilu3 poistettu 1.1.2027 (versiohistoriassa 09c42ea).
// Kun vertailu on ohi: poista reitit App.jsx:stä, näiden ehdot ja tämä tiedosto.
export const HOME_BOXES_PATH = '/kokeilu'
export const HOME_EMOJIS_PATH = '/kokeilu2'
export const HOME_BOXES_EMOJIS_PATH = '/kokeilu3'

export function useHomeBoxes() {
  const { pathname } = useLocation()
  return pathname === HOME_BOXES_PATH || pathname === HOME_BOXES_EMOJIS_PATH
}

export function useHomeEmojis() {
  const { pathname } = useLocation()
  return pathname === HOME_EMOJIS_PATH || pathname === HOME_BOXES_EMOJIS_PATH
}
