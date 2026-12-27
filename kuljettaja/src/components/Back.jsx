import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, GUTTER } from '../theme'
import { RoundButton, Title } from './ui'

const TAP = 48
const TOP = 4
const ROW = TOP + TAP
// Otsikon alla olevan rivin (below) korkeus ja sen siirtymä nuolen viereen.
export const BELOW = 64
export const BELOW_SHIFT = 52
const BELOW_UP = (BELOW + TAP) / 2
// Kun sivua on vieritetty, sisältö näkyy tästä alaspäin.
export const SCROLLED_BAR = ROW + BELOW - BELOW_UP
// Sivun sisältö alkaa tämän verran puhelimen yläpalkin alapuolelta.
export const BACK_BAR = 62

// Takaisin-nuoli vasemmassa yläkulmassa ja otsikko sen vieressä (käyttäjä
// 27.12.2026, ruksin tilalle). Rivi on valkoinen ja sivu vierii sen alle:
// kelluva nappi peittäisi rivien alut. Otsikko liukuu pois vierityksen
// (scrollY) mukana, nuoli jää, ja otsikon alla oleva rivi (below) nousee
// otsikon paikalle nuolen viereen. Kartan päällä (onMap) pieni valkoinen nappi.
export default function Back({ title, right, scrollY, below, fallback = '/', onMap = false }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const back = () => (router.canGoBack() ? router.back() : router.replace(fallback))
  if (onMap) return <RoundButton small onMap Icon={ArrowLeft} label="Takaisin" onPress={back} style={[styles.onMap, { top: insets.top + 14 }]} />
  const follow = (to) => scrollY?.interpolate({ inputRange: [0, TAP], outputRange: [0, to], extrapolate: 'clamp' }) ?? 0
  const translateY = follow(-TAP)
  return (
    <View pointerEvents="box-none" style={styles.top}>
      <View style={[styles.bar, { height: insets.top + ROW }]} />
      {below && <Animated.View style={[styles.below, { top: insets.top + ROW, transform: [{ translateY: follow(-BELOW_UP) }, { translateX: follow(BELOW_SHIFT) }] }]}>{below}</Animated.View>}
      <View pointerEvents="box-none" style={[styles.row, { marginTop: insets.top + TOP }]}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Takaisin" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <ArrowLeft size={24} strokeWidth={2} color={colors.black} />
        </Pressable>
        <Animated.View pointerEvents="none" style={[styles.title, { transform: [{ translateY }] }]}>
          {title && <Title lines={1}>{title}</Title>}
          {right}
        </Animated.View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, right: 0, left: 0 },
  bar: { position: 'absolute', top: 0, right: 0, left: 0, backgroundColor: colors.white },
  // Alkaa ruudun ulkopuolelta: siirtyessään rivi peittää sisällön myös nuolen alta.
  below: { position: 'absolute', right: 0, left: -BELOW_SHIFT, height: BELOW, paddingLeft: BELOW_SHIFT, backgroundColor: colors.white },
  // Otsikko leikkautuu rivin yläreunaan eikä liu'u kellon ja akun päälle.
  row: { flexDirection: 'row', height: TAP, overflow: 'hidden' },
  // Nuolen kärki samassa linjassa sisällön kanssa, osuma-alue sitä isompi.
  button: { width: TAP, alignItems: 'center', justifyContent: 'center', marginLeft: GUTTER - 17 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginLeft: 4, paddingRight: GUTTER },
  onMap: { position: 'absolute', left: GUTTER },
  pressed: { opacity: 0.6 },
})
