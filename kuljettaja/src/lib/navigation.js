import { Linking } from 'react-native'

// Pyörällä pyöräilyreitti, skootterilla ja autolla ajoreitti.
export const isBike = (vehicle) => vehicle === 'bike' || vehicle === 'ebike'

// Ajo-ohjeet Google Mapsiin puhelimen omasta sijainnista.
export function openRoute(point, vehicle) {
  const mode = isBike(vehicle) ? 'bicycling' : 'driving'
  return Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}&travelmode=${mode}`).catch(() => {})
}
