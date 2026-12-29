import { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { dayName } from '../lib/dates'
import { formatEuro } from '../lib/home'
import { colors, fonts, GUTTER, texts } from '../theme'
import Deliveries from './Deliveries'

const MOVE_MS = 220

// Päivä kiinni, napautus avaa sen keikat (käyttäjän valinta demoista 29.12.2026).
// Muut päivät eivät sulkeudu samalla: muuten napautettu rivi hyppäisi pois sormen alta.
export default function DayFold({ day, gigs, cents }) {
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronUp : ChevronDown
  return (
    <>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        aria-expanded={open}
        style={({ pressed }) => [styles.row, open && styles.opened, pressed && styles.pressed]}
      >
        <Text style={[texts.row, styles.name]} numberOfLines={1}>
          {dayName(day)}
        </Text>
        <Text style={styles.cents}>{formatEuro(cents)}</Text>
        <Chevron size={20} strokeWidth={2} color={colors.icon} style={styles.chevron} />
      </Pressable>
      <Fold open={open}>
        <Deliveries gigs={gigs} plain />
      </Fold>
    </>
  )
}

// Sisältö mitataan ensin, ja sitten korkeus liukuu siihen. Suljettuna sisältöä ei ole.
function Fold({ open, children }) {
  const [mounted, setMounted] = useState(open)
  const [height, setHeight] = useState(0)
  const [shown] = useState(() => new Animated.Value(0))
  if (open && !mounted) setMounted(true)
  const ready = open && height > 0
  useEffect(() => {
    Animated.timing(shown, { toValue: ready ? 1 : 0, duration: MOVE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => finished && !open && setMounted(false))
  }, [ready, open, shown])
  if (!mounted) return null
  return (
    <Animated.View style={[styles.fold, { height: shown.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }]}>
      <View style={styles.inside} onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}>
        {children}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, marginHorizontal: -GUTTER, paddingVertical: 10, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  opened: { borderColor: 'transparent' },
  name: { flex: 1 },
  cents: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  chevron: { marginRight: -4 },
  fold: { overflow: 'hidden', marginHorizontal: -GUTTER },
  inside: { position: 'absolute', top: 0, right: 0, left: 0, paddingHorizontal: GUTTER, paddingBottom: 12, borderBottomWidth: 1, borderColor: colors.line },
  pressed: { opacity: 0.6 },
})
