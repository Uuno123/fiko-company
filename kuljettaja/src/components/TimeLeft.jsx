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
  return <Text style={styles.time}>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}</Text>
}

const styles = StyleSheet.create({
  // Yhtä leveät numerot: teksti ei nyi.
  time: { fontVariant: ['tabular-nums'] },
})
