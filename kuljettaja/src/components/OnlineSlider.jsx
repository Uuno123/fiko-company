import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { ChevronsLeft, ChevronsRight } from 'lucide-react-native'
import { colors, fonts } from '../theme'

const HEIGHT = 64
const INSET = 5
const KNOB = HEIGHT - INSET * 2
// Näin iso osa matkasta on vedettävä: tahaton hipaisu ei vaihda tilaa.
const COMMIT = 0.6

// Liu'uta oikealle = online, takaisin vasemmalle = offline. Kaikki liike on
// siirtoa ja läpinäkyvyyttä, joten se pysyy sulavana myös hitaalla puhelimella.
export default function OnlineSlider({ online, onChange }) {
  const [max, setMax] = useState(0)
  const [x] = useState(() => new Animated.Value(0))
  const startX = useRef(0)
  const rest = online ? max : 0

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
  const offlineLabel = fade(0, 0.4, [1, 0])
  const onlineLook = fade(0.8, 1, [0, 1])

  function release(event) {
    const moved = (event.nativeEvent.pageX - startX.current) * (online ? -1 : 1)
    if (max > 0 && moved > max * COMMIT) onChange(!online)
    else settle(rest)
  }

  return (
    <View
      style={styles.track}
      onLayout={(event) => setMax(event.nativeEvent.layout.width - KNOB - INSET * 2)}
      accessible
      accessibilityRole="switch"
      accessibilityLabel="Online"
      accessibilityState={{ checked: online }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => onChange(!online)}
      onStartShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => {
        startX.current = event.nativeEvent.pageX
      }}
      onResponderMove={(event) => x.setValue(Math.min(max, Math.max(0, rest + event.nativeEvent.pageX - startX.current)))}
      onResponderRelease={release}
      onResponderTerminate={() => settle(rest)}
    >
      <Animated.View pointerEvents="none" style={[styles.layer, styles.white, { opacity: onlineLook }]}>
        <Text style={[styles.label, styles.beforeKnob]}>Liu’uta lopettaaksesi</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.layer, { opacity: offlineLabel }]}>
        <Text style={[styles.label, styles.afterKnob]}>Liu’uta aloittaaksesi</Text>
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.knob, { transform: [{ translateX: x }] }]}>
        <ChevronsRight size={24} strokeWidth={2.2} color={colors.black} />
        <Animated.View style={[styles.face, { opacity: onlineLook }]}>
          <ChevronsLeft size={24} strokeWidth={2.2} color={colors.white} />
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const fill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, backgroundColor: colors.black, userSelect: 'none', touchAction: 'none' },
  layer: { ...fill, borderRadius: HEIGHT / 2 },
  white: { borderWidth: 1, borderColor: '#d6d6d2', backgroundColor: colors.white },
  label: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  afterKnob: { paddingLeft: KNOB / 2, color: colors.white },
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
