import { useState } from 'react'

// Keikan ajettu matka osuus kerrallaan: ravintolaan ja sieltä asiakkaalle. Osuuden
// pituus on kartan pisin lukema siitä eli lukema osuuden alussa. Jos kartta ei
// ehtinyt mitata, käytetään pysähdyksen arviota (stop.km).
export function useDrivenKm() {
  const [log] = useState(() => {
    let legs = {}
    let before = 0
    const legKm = ({ id, km }) => (id in legs ? legs[id] / 1000 : (km ?? 0))
    return {
      measure: ({ id, meters }) => {
        legs[id] = Math.max(legs[id] ?? 0, meters)
      },
      arrived: (stop) => {
        before += legKm(stop)
      },
      // Palauttaa toimituksen matkan ja aloittaa seuraavan alusta.
      delivered: (stop) => {
        const km = before + legKm(stop)
        legs = {}
        before = 0
        return km
      },
    }
  })
  return log
}
