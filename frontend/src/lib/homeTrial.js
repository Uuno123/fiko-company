import { useLocation } from 'react-router-dom'

// Puhelimen pääsivu (käyttäjä 31.12.2026): hakupalkki kategorioiden tilalla, osoite ilman pinniä.
// Vertailuversiot omissa osoitteissaan:
// - /kokeilu: kuten pääsivu, mutta hakupalkin tilalla kategoriat Icons8-kuvilla.
// - /kokeilu2: aiempi versio käyttäjän kuvakaappauksesta: musta pinni, aiemmat ravintolakuvat.
// - /kokeilu3: 30.12. versio toisesta kuvakaappauksesta: kuten /kokeilu2, mutta Manrope-fontti, osoite yhdellä
//   rivillä harmaan pinniympyrän vieressä ja palkissa vedin ja pyöreä nuoli. Tyylit pages/HomeEarlier.css.
// Kun vertailu on ohi: poista reitit App.jsx:stä, näiden ehdot ja tämä tiedosto.
export const HOME_ICONS_PATH = '/kokeilu'
export const HOME_CLASSIC_PATH = '/kokeilu2'
export const HOME_EARLIER_PATH = '/kokeilu3'

export function useHomeIcons() {
  return useLocation().pathname === HOME_ICONS_PATH
}

// Musta pinni ja aiemmat ravintolakuvat: /kokeilu2 ja /kokeilu3.
export function useHomeClassic() {
  const { pathname } = useLocation()
  return pathname === HOME_CLASSIC_PATH || pathname === HOME_EARLIER_PATH
}

export function useHomeEarlier() {
  return useLocation().pathname === HOME_EARLIER_PATH
}
