import { useLocation } from 'react-router-dom'

// Puhelimen etusivun kokeiluversio omassa osoitteessaan:
// - /kokeilu: kuten pääsivu, mutta ravintolat pieninä neliökortteina (käyttäjä 1.1.2027).
// Poistettu 1.1.2027: piirroskategoriat /kokeilu2 ja /kokeilu3 (versiohistoriassa aa9df8c)
// ja sitä vanhemmat versiot (09c42ea).
// Kun vertailu on ohi: poista reitti App.jsx:stä, boxCards HomeFeedistä ja tämä tiedosto.
export const HOME_BOXES_PATH = '/kokeilu'

export function useHomeBoxes() {
  return useLocation().pathname === HOME_BOXES_PATH
}
