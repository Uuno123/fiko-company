import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { ChevronsLeft, ChevronsRight } from 'lucide-react-native'
import { colors, fonts } from '../theme'

const HEIGHT = 64
const INSET = 5
const KNOB = HEIGHT - INSET * 2
// Näin iso osa matkasta on vedettävä: tahaton hipaisu ei vaihda tilaa.
const COMMIT = 0.6
// Vahvistuksen jälkeen näkymä ehtii vaihtua, ennen kuin säädin palaa alkuun.
const RETURN_MS = 400

// Musta liukusäädin: vahinkopainallus ei tee mitään. Kaikki liike on siirtoa ja
// läpinäkyvyyttä, joten se pysyy sulavana myös hitaalla puhelimella.
// title: teksti, joka näkyy ennen vetoa. aside: pieni teksti oikeassa reunassa.
// soft: harmaa, mutta toimii. Näkymä kysyy silloin vahvistuksen.
// backTitle: säätimen voi vetää myös takaisin (on = nyt oikealla). Ilman tätä
// säädin vahvistaa yhden asian, kuten napin painallus, ja palaa sitten alkuun.
export default function Slider({ title, backTitle, label = title, aside, on = false, soft = false, disabled = false, onChange }) {
  const [max, setMax] = useState(0)
  const [x] = useState(() => new Animated.Value(0))
  const startX = useRef(0)
  const rest = on ? max : 0

  const settle = (toValue) =>
    Animated.timing(x, { toValue, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()

  useEffect(() => {
    Animated.timing(x, { toValue: rest, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [rest, x])

  // Teksti väistyy vedon alussa, ja väri vaihtuu vasta aivan lopussa: kesken
  // vedon säädin on selvästi musta eikä harmaa sekoitus.
  const end = Math.max(1, max)
  const fade = (from, to, outputRange) =>
    x.interpolate({ inputRange: [end * from, end * to], outputRange, extrapolate: 'clamp' })
  const titleLook = fade(0, 0.4, [1, 0])
  const onLook = fade(0.8, 1, [0, 1])
  const offLook = backTitle ? fade(0.8, 1, [1, 0]) : 1

  function release(event) {
    const moved = (event.nativeEvent.pageX - startX.current) * (on ? -1 : 1)
    if (max > 0 && moved > max * COMMIT) {
      onChange(!on)
      if (!backTitle) Animated.sequence([Animated.timing(x, { toValue: max, duration: 90, useNativeDriver: true }), Animated.delay(RETURN_MS), Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true })]).start()
    } else settle(rest)
  }

  return (
    <View
      style={styles.track}
      onLayout={(event) => setMax(event.nativeEvent.layout.width - KNOB - INSET * 2)}
      accessible
      accessibilityRole={backTitle ? 'switch' : 'button'}
      accessibilityLabel={label}
      accessibilityState={backTitle ? { checked: on } : { disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => !disabled && onChange(!on)}
      onStartShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => {
        startX.current = event.nativeEvent.pageX
      }}
      onResponderMove={(event) => x.setValue(Math.min(max, Math.max(0, rest + event.nativeEvent.pageX - startX.current)))}
      onResponderRelease={release}
      onResponderTerminate={() => settle(rest)}
    >
      {backTitle && (
        <Animated.View pointerEvents="none" style={[styles.layer, styles.white, { opacity: onLook }]}>
          <Text style={[styles.label, styles.beforeKnob]}>{backTitle}</Text>
        </Animated.View>
      )}
      <Animated.View pointerEvents="none" style={[styles.layer, styles.blackLayer, soft && styles.softLayer, disabled && styles.off, { opacity: offLook }]} />
      <Animated.View pointerEvents="none" style={[styles.layer, { opacity: titleLook }]}>
        <Text style={[styles.label, styles.afterKnob, soft && styles.softText, disabled && styles.offText]}>{title}</Text>
        {aside && !disabled && <Text style={styles.aside}>{aside}</Text>}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.knob, { transform: [{ translateX: x }] }]}>
        <ChevronsRight size={24} strokeWidth={2.2} color={disabled ? colors.icon : colors.black} />
        {backTitle && (
          <Animated.View style={[styles.face, { opacity: onLook }]}>
            <ChevronsLeft size={24} strokeWidth={2.2} color={colors.white} />
          </Animated.View>
        )}
      </Animated.View>
    </View>
  )
}

const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, userSelect: 'none', touchAction: 'none' },
  layer: { ...fill, borderRadius: HEIGHT / 2 },
  // Oma kerroksensa eikä koko säätimen tausta: muuten musta kuultaa valkoisen reunasta.
  blackLayer: { backgroundColor: colors.black },
  softLayer: { backgroundColor: colors.track },
  softText: { color: colors.darkGray },
  off: { backgroundColor: colors.fill },
  offText: { color: colors.gray },
  white: { borderWidth: 1, borderColor: '#d6d6d2', backgroundColor: colors.white },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  afterKnob: { paddingLeft: KNOB / 2, color: colors.white },
  aside: { position: 'absolute', right: 22, fontFamily: fonts.medium, fontSize: 15, color: colors.white, opacity: 0.75 },
  beforeKnob: { paddingRight: KNOB / 2 },
  knob: {
    position: 'absolute',
    top: INSET,
    left: INSET,
    width: KNOB,
    height: KNOB,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: KNOB / 2,
    backgroundColor: colors.white,
  },
  face: { ...fill, borderRadius: KNOB / 2, backgroundColor: colors.black },
})
