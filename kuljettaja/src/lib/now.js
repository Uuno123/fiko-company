import { useEffect, useState } from 'react'

const TICK_MS = 15_000

// Kellonaika, joka päivittyy itsestään: arviot eivät jää vanhoiksi.
export function useNow(tick = TICK_MS) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), tick)
    return () => clearInterval(timer)
  }, [tick])
  return now
}

// Ravintolan arvio: "n. 17.05" (käyttäjä 28.12.2026).
export const about = (time) => `n.\u00a0${clock(time)}`

// "17.05"
export function clock(time) {
  const date = new Date(time)
  return `${date.getHours()}.${String(date.getMinutes()).padStart(2, '0')}`
}
