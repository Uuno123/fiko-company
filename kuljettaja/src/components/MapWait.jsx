import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { colors, floating, fonts } from '../theme'

const RING = 190
const RING_MS = 2400
const FADE_MS = 450
// Jos kartta ei lataudu, tausta ei jää sen päälle loputtomiin.
const GIVE_UP_MS = 10_000

// Toistuva liike. Pysähtyy, kun näkymä poistuu. Selaimessa ei ole natiivia ajuria,
// ja sen kanssa toisto jäisi yhteen kierrokseen.
function useLoop(ms, { delay, still }) {
  const [value] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (still) return undefined
    const loop = Animated.loop(Animated.timing(value, { toValue: 1, duration: ms, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }))
    const timer = setTimeout(() => loop.start(), delay)
    return () => {
      clearTimeout(timer)
      loop.stop()
    }
  }, [value, ms, delay, still])
  return value
}

function Ring({ delay = 0, still }) {
  const value = useLoop(RING_MS, { delay, still })
  const look = still
    ? { opacity: 0.1, transform: [{ scale: 0.5 }] }
    : { opacity: value.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.22, 0] }), transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.12, 1] }) }] }
  return <Animated.View style={[styles.ring, look]} />
}

// Näkyy kartan päällä, kunnes kuljettajan sijainti on löytynyt ja kartta on piirtynyt.
// Vain sykkivä piste ja teksti: piirretty kartta hylättiin (käyttäjä 30.12.2026).
// Piste on samassa kohdassa, johon oma sijainti tulee.
// searching: sijaintia haetaan. drawn: oikea kartta näkyy. off: sijaintia ei saada.
// bottom: näin paljon paneeli peittää alareunasta.
export default function MapWait({ searching, drawn, off, bottom }) {
  const { height } = useWindowDimensions()
  const [late, setLate] = useState(false)
  const [still, setStill] = useState(false)
  const ready = drawn || late
  const shown = !off && (searching || !ready)
  const [mounted, setMounted] = useState(true)
  if (shown && !mounted) setMounted(true)
  const [look] = useState(() => new Animated.Value(1))
  const [ground] = useState(() => new Animated.Value(1))

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {})
  }, [])
  useEffect(() => {
    if (ready) return undefined
    const timer = setTimeout(() => setLate(true), GIVE_UP_MS)
    return () => clearTimeout(timer)
  }, [ready])
  useEffect(() => {
    Animated.timing(ground, { toValue: ready ? 0 : 1, duration: FADE_MS, useNativeDriver: true }).start()
  }, [ready, ground])
  useEffect(() => {
    Animated.timing(look, { toValue: shown ? 1 : 0, duration: shown ? 0 : FADE_MS, useNativeDriver: true }).start(({ finished }) => finished && !shown && setMounted(false))
  }, [shown, look])

  if (!mounted) return null
  const text = searching ? 'Etsitään sijaintiasi' : 'Avataan karttaa'
  return (
    <Animated.View pointerEvents="none" style={[styles.fill, { opacity: look }]}>
      <Animated.View style={[styles.fill, styles.ground, { opacity: ground }]} />
      {/* Paneelin korkeus selviää heti, kun se on piirtynyt. */}
      {bottom > 0 && (
        <View style={[styles.spot, { top: (height - bottom) / 2 - RING / 2 }]}>
          <Ring still={still} />
          {!still && <Ring delay={RING_MS / 2} />}
          <View style={styles.dot} />
          <View style={styles.label} accessible accessibilityLiveRegion="polite">
            <Text style={styles.text}>{text}</Text>
          </View>
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fill: StyleSheet.absoluteFill,
  ground: { backgroundColor: '#e9e9e7' },
  spot: { position: 'absolute', right: 0, left: 0, height: RING, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, backgroundColor: colors.black },
  // Sama piste kuin kartalla.
  dot: { width: 24, height: 24, borderWidth: 4, borderColor: colors.white, borderRadius: 12, backgroundColor: colors.black, ...floating },
  label: { position: 'absolute', top: RING / 2 + 26, height: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.white, ...floating },
  text: { fontFamily: fonts.semibold, fontSize: 14, color: colors.black },
})
