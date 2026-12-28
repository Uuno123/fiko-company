import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, GUTTER } from '../theme'
import { RoundButton, Title } from './ui'

const TAP = 48
const TOP = 4
const ROW = TOP + TAP
// Sivun sisältö alkaa tämän verran puhelimen yläpalkin alapuolelta.
export const BACK_BAR = 62

// Takaisin-nuoli vasemmassa yläkulmassa ja otsikko sen vieressä (käyttäjä
// 27.12.2026, ruksin tilalle). Rivi on valkoinen, sivu vierii sen alle, ja rivi saa
// silloin varjon (scrollY). Kartan päällä (onMap) pieni valkoinen nappi.
export default function Back({ title, scrollY, fallback = '/', onMap = false }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const back = () => (router.canGoBack() ? router.back() : router.replace(fallback))
  if (onMap) return <RoundButton small onMap Icon={ArrowLeft} label="Takaisin" onPress={back} style={[styles.onMap, { top: insets.top + 14 }]} />
  return (
    <View pointerEvents="box-none" style={styles.top}>
      {scrollY && (
        <Animated.View
          style={[styles.bar, styles.shadow, { height: insets.top + ROW, opacity: scrollY.interpolate({ inputRange: [0, 12], outputRange: [0, 1], extrapolate: 'clamp' }) }]}
        />
      )}
      <View style={[styles.bar, { height: insets.top + ROW }]} />
      <View pointerEvents="box-none" style={[styles.row, { marginTop: insets.top + TOP }]}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Takaisin" style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <ArrowLeft size={24} strokeWidth={2} color={colors.black} />
        </Pressable>
        <View style={styles.title}>{title && <Title lines={1}>{title}</Title>}</View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, right: 0, left: 0 },
  bar: { position: 'absolute', top: 0, right: 0, left: 0, backgroundColor: colors.white },
  shadow: { shadowColor: '#14150f', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 },
  row: { flexDirection: 'row', height: TAP },
  // Nuolen kärki samassa linjassa sisällön kanssa, osuma-alue sitä isompi.
  button: { width: TAP, alignItems: 'center', justifyContent: 'center', marginLeft: GUTTER - 17 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', marginLeft: 4, paddingRight: GUTTER },
  onMap: { position: 'absolute', left: GUTTER },
  pressed: { opacity: 0.6 },
})
