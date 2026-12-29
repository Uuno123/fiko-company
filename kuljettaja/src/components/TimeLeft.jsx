import { useEffect, useState } from 'react'
import { StyleSheet, Text } from 'react-native'

const secondsTo = (until) => Math.max(0, Math.ceil((until - Date.now()) / 1000))

// Sekunnit annettuun hetkeen, päivittyy sekunnin välein.
export function useSecondsLeft(until) {
  const [seconds, setSeconds] = useState(() => secondsTo(until))
  useEffect(() => {
    const update = () => setSeconds(secondsTo(until))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [until])
  return seconds
}

// Jäljellä oleva aika sopia hinnasta, "1:58" (käyttäjä 28.12.2026). Vain teksti, jotta se
// käy toisen tekstin sisään.
export default function TimeLeft({ until }) {
  const seconds = useSecondsLeft(until)
  return (
    <Text>
      <Text style={styles.digits}>{Math.floor(seconds / 60)}</Text>:<Text style={styles.digits}>{String(seconds % 60).padStart(2, '0')}</Text>
    </Text>
  )
}

const styles = StyleSheet.create({
  // Yhtä leveät numerot, jotta teksti ei nyi. Kaksoispiste on ilman niitä, muuten sen
  // ympärille jää rako.
  digits: { fontVariant: ['tabular-nums'] },
})
