import { useLocation } from 'react-router-dom'

// Etusivun kokeiluversio (käyttäjä 31.12.2026): kuvarivi ilman pillereitä ja osoite ilman pinniä.
// Julkaistulla sivulla vain osoitteessa /kokeilu, pääosoite pysyy ennallaan. Omalla koneella aina.
// Kun kokeilu hyväksytään: palauta true. Kun se hylätään: poista tämä, /kokeilu-reitti ja ehdot.
export const HOME_TRIAL_PATH = '/kokeilu'

export function useHomeTrial() {
  const { pathname } = useLocation()
  return import.meta.env.DEV || pathname === HOME_TRIAL_PATH
}
