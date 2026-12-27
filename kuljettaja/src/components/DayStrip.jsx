import { useEffect, useRef } from 'react'
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native'
import { shortDayName } from '../lib/dates'
import { colors, fonts, GUTTER } from '../theme'

// Päivät vaakaan liukuvana rivinä, uusin ensin (käyttäjä 27.12.2026).
// endSpace: tyhjää rivin loppuun, kun rivi siirtyy nuolen viereen.
export default function DayStrip({ days, active, onSelect, endSpace }) {
  const strip = useRef(null)
  const lefts = useRef([])

  useEffect(() => {
    if (lefts.current[active] != null) strip.current?.scrollTo({ x: lefts.current[active] - GUTTER, animated: true })
  }, [active])

  return (
    <ScrollView
      ref={strip}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.content, { paddingRight: GUTTER + endSpace }]}
    >
      {days.map(({ day }, index) => {
        const on = index === active
        return (
          <Pressable
            key={day.getTime()}
            onLayout={({ nativeEvent }) => {
              lefts.current[index] = nativeEvent.layout.x
            }}
            onPress={() => onSelect(index)}
            hitSlop={{ top: 6, bottom: 6 }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [styles.day, on && styles.on, pressed && styles.pressed]}
          >
            <Text style={[styles.text, on && styles.onText]}>{shortDayName(day)}</Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: 8, paddingLeft: GUTTER },
  day: { height: 36, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 18, backgroundColor: colors.fill },
  on: { backgroundColor: colors.black },
  text: { fontFamily: fonts.semibold, fontSize: 14, color: colors.black },
  onText: { color: colors.white },
  pressed: { opacity: 0.6 },
})
