import { useEffect, useRef, useState } from 'react'
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowLeft } from 'lucide-react-native'
import { colors, fonts } from '../theme'

export const TITLE_BAR = 52
const useNativeDriver = Platform.OS !== 'web'

// Yläpalkki "Näytä kaikki" -sivulle ja Tili-sivulle (käyttäjä 16.12.2026):
// ylhäällä pelkkä nuoli ilman taustaa; kun sivun iso otsikko vierii pois,
// esiin liukuu valkoinen palkki, jossa nuoli ja sivun nimi keskellä.
// Käyttö: const { stuck, onScroll } = useStuckOnScroll(); sisällön yläreunaan
// tilaa insets.top + TITLE_BAR, ja <ScrollTitleBar title onBack stuck />
// viimeisenä lapsena.
export function useStuckOnScroll(threshold = TITLE_BAR + 20) {
  const [stuck, setStuck] = useState(false)
  const onScroll = (e) => {
    const next = e.nativeEvent.contentOffset.y > threshold
    if (next !== stuck) setStuck(next)
  }
  return { stuck, onScroll }
}

export default function ScrollTitleBar({ title, onBack, stuck }) {
  const insets = useSafeAreaInsets()
  const anim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    Animated.timing(anim, { toValue: stuck ? 1 : 0, duration: 200, useNativeDriver }).start()
  }, [stuck, anim])

  return (
    <View style={[styles.bar, { paddingTop: insets.top, height: insets.top + TITLE_BAR }]} pointerEvents="box-none">
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.barBg,
          { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }] },
        ]}
      />
      <View style={styles.row} pointerEvents="box-none">
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [styles.back, pressed && { opacity: 0.5 }]}
            accessibilityRole="button"
            accessibilityLabel="Takaisin"
          >
            <ArrowLeft size={24} strokeWidth={2} color={colors.black} />
          </Pressable>
        ) : (
          <View style={styles.back} />
        )}
        <Animated.Text style={[styles.title, { opacity: anim }]} numberOfLines={1}>
          {title}
        </Animated.Text>
        <View style={styles.back} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  barBg: {
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: '#ececea',
  },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center', fontFamily: fonts.headingBold, fontSize: 16.5, color: colors.black },
})
