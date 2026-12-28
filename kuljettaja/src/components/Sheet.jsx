import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Check } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ignoreNextClick } from '../lib/browserDrag'
import { colors, fonts, GUTTER, texts } from '../theme'

const CLOSE = 70
const FLICK = 24
const FLICK_MS = 250

// Valinta, joka nousee alhaalta. options: [{ key, title, text }].
// Listan tilalle voi antaa oman sisällön: children(close), jossa close(sitten).
// Sulkeutuu vetämällä alas, taustasta, Androidin paluunapista ja valittaessa.
export default function Sheet({ title, text: intro, options, selected, onSelect, onClose, children }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const [open] = useState(() => new Animated.Value(0))
  const [tall, setTall] = useState(height)
  const drag = useRef({ y: 0, at: 0 })

  const show = (duration) => Animated.timing(open, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  const close = (then = onClose) => Animated.timing(open, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(then)
  useEffect(() => {
    show(260)
    // Vain kerran, kun valinta avataan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Veto alkaa yläosasta: lista vierii normaalisti.
  const swipe = {
    onStartShouldSetResponder: () => true,
    onResponderGrant: ({ nativeEvent }) => {
      drag.current = { y: nativeEvent.pageY, at: nativeEvent.timestamp }
      return true
    },
    onResponderTerminationRequest: () => false,
    onResponderMove: ({ nativeEvent }) => open.setValue(Math.min(1, 1 - (nativeEvent.pageY - drag.current.y) / tall)),
    onResponderRelease: ({ nativeEvent }) => {
      const down = nativeEvent.pageY - drag.current.y
      if (down > 4) ignoreNextClick()
      if (down > CLOSE || (down > FLICK && nativeEvent.timestamp - drag.current.at < FLICK_MS)) close()
      else show(160)
    },
    onResponderTerminate: () => show(160),
  }

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={() => close()}>
      <View style={styles.fill}>
        <Animated.View style={[styles.backdrop, { opacity: open }]}>
          <Pressable style={styles.fill} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Sulje" />
        </Animated.View>
        <Animated.View
          onLayout={({ nativeEvent }) => setTall(nativeEvent.layout.height)}
          style={[styles.sheet, { maxHeight: height * 0.8, paddingBottom: insets.bottom + 14, transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [tall, 0] }) }] }]}
        >
          <View style={styles.top} {...swipe}>
            <View style={styles.grip} />
            <Text style={texts.heading} accessibilityRole="header">
              {title}
            </Text>
            {intro && <Text style={styles.text}>{intro}</Text>}
          </View>
          {children ? (
            children(close)
          ) : (
            <ScrollView style={styles.list}>
              {options.map(({ key, title: name, text }) => (
                <Pressable
                  key={key}
                  onPress={() => close(() => onSelect(key))}
                  accessibilityRole="button"
                  accessibilityState={{ selected: key === selected }}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                >
                  <View style={styles.main}>
                    <Text style={styles.name}>{name}</Text>
                    <Text style={styles.text}>{text}</Text>
                  </View>
                  {key === selected && <Check size={20} strokeWidth={2.4} color={colors.black} />}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1, userSelect: 'none' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20, 21, 15, 0.45)' },
  sheet: { position: 'absolute', right: 0, bottom: 0, left: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: colors.white },
  top: { paddingTop: 10, paddingBottom: 16, paddingHorizontal: GUTTER, touchAction: 'none' },
  grip: { alignSelf: 'center', width: 36, height: 4, marginBottom: 18, borderRadius: 2, backgroundColor: '#d6d6d2' },
  list: { flexGrow: 0, paddingHorizontal: GUTTER },
  option: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 68, borderTopWidth: 1, borderColor: colors.line },
  main: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  pressed: { opacity: 0.6 },
})
