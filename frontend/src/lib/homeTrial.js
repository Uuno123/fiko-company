import { useLocation } from 'react-router-dom'

// Etusivun versiot rinnakkain vertailua varten (käyttäjä 31.12.2026):
// - pääosoite: pillerit, osoite ilman pinniä
// - /kokeilu: kuvarivi ilman pillereitä, osoite ilman pinniä. Omalla koneella myös pääosoitteessa.
// - /kokeilu2: aiempi versio käyttäjän kuvakaappauksesta: piirretyt kategoriat, musta pinni, aiemmat ravintolakuvat.
// - /kokeilu3: 30.12. versio toisesta kuvakaappauksesta: kuten /kokeilu2, mutta Manrope-fontti, osoite yhdellä
//   rivillä harmaan pinniympyrän vieressä ja palkissa vedin ja pyöreä nuoli. Tyylit pages/HomeEarlier.css.
// Kun yksi valitaan: jätä sen haara, poista muut, reitit App.jsx:stä ja tämä tiedosto.
export const HOME_TRIAL_PATH = '/kokeilu'
export const HOME_CLASSIC_PATH = '/kokeilu2'
export const HOME_EARLIER_PATH = '/kokeilu3'

// Piirretyt kategoriat, musta pinni ja aiemmat ravintolakuvat: /kokeilu2 ja /kokeilu3.
export function useHomeClassic() {
  const { pathname } = useLocation()
  return pathname === HOME_CLASSIC_PATH || pathname === HOME_EARLIER_PATH
}

export function useHomeEarlier() {
  return useLocation().pathname === HOME_EARLIER_PATH
}

export function useHomeTrial() {
  const { pathname } = useLocation()
  if (pathname === HOME_CLASSIC_PATH || pathname === HOME_EARLIER_PATH) return false
  return import.meta.env.DEV || pathname === HOME_TRIAL_PATH
}
