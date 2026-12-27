import { useEffect, useState } from 'react'

const TICK_MS = 15_000

// Kellonaika, joka päivittyy itsestään: arviot eivät jää vanhoiksi.
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [])
  return now
}

// "17.05"
export function clock(time) {
  const date = new Date(time)
  return `${date.getHours()}.${String(date.getMinutes()).padStart(2, '0')}`
}
