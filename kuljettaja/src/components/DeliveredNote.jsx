import { useEffect, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { formatEuro } from '../lib/home'
import { colors, floating, fonts, texts } from '../theme'

const SHOWN_MS = 5000
const MOVE_MS = 260

// Toimituksen jälkeen palataan suoraan etusivulle ilman Jatka-nappia (käyttäjän
// valinta 28.12.2026). Tämä ilmoitus kartan yläreunassa katoaa itsestään.
export default function DeliveredNote({ text, cents, todayCents, top, onHide }) {
  const [shown] = useState(() => new Animated.Value(0))
  useEffect(() => {
    const move = (toValue) => Animated.timing(shown, { toValue, duration: MOVE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    move(1).start()
    const timer = setTimeout(() => move(0).start(({ finished }) => finished && onHide()), SHOWN_MS)
    return () => clearTimeout(timer)
    // Uusi ilmoitus on uusi komponentti (key), joten ajastin alkaa vain kerran.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[styles.note, { top, opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }] }]}
    >
      <View style={styles.main}>
        <Text style={styles.title}>Toimitettu</Text>
        <Text style={texts.small} numberOfLines={1}>
          {text}
        </Text>
      </View>
      <View style={styles.side}>
        <Text style={styles.title}>+{formatEuro(cents)}</Text>
        <Text style={texts.small}>Tänään {formatEuro(todayCents)}</Text>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  note: { ...floating, position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 18, backgroundColor: colors.white },
  main: { flex: 1 },
  side: { alignItems: 'flex-end' },
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
})
