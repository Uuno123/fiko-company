import { useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { clock } from '../lib/now'
import { colors, fonts } from '../theme'

const ITEM = 48
const SIDES = 2

// Kellonaikojen rulla: valittu aika on keskellä isona, muut haalistuvat.
// Rulla pysähtyy aina ajan kohdalle, ja aikaa voi myös napauttaa.
export default function TimeWheel({ times, selected, onChange }) {
  const wheel = useRef(null)
  const [first] = useState(() => times.indexOf(selected) * ITEM)
  const [y] = useState(() => new Animated.Value(first))
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
      useNativeDriver: true,
      listener: ({ nativeEvent }) => {
        const index = Math.round(nativeEvent.contentOffset.y / ITEM)
        onChange(times[Math.min(times.length - 1, Math.max(0, index))])
      },
    }),
  )

  return (
    <View style={styles.wheel}>
      <View pointerEvents="none" style={styles.middle} />
      <Animated.ScrollView
        ref={wheel}
        onLayout={() => wheel.current?.scrollTo({ y: first, animated: false })}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={ITEM}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.times}
      >
        {times.map((time, index) => {
          const at = (outputRange) =>
            y.interpolate({ inputRange: [-2, -1, 0, 1, 2].map((step) => (index + step) * ITEM), outputRange, extrapolate: 'clamp' })
          return (
            <Pressable
              key={time}
              onPress={() => wheel.current?.scrollTo({ y: index * ITEM, animated: true })}
              accessibilityRole="button"
              accessibilityState={{ selected: time === selected }}
              style={styles.item}
            >
              <Animated.Text style={[styles.time, { opacity: at([0.3, 0.55, 1, 0.55, 0.3]), transform: [{ scale: at([0.6, 0.7, 1, 0.7, 0.6]) }] }]}>
                {clock(time)}
              </Animated.Text>
            </Pressable>
          )
        })}
      </Animated.ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  wheel: { height: ITEM * (SIDES * 2 + 1), marginBottom: 8 },
  times: { paddingVertical: ITEM * SIDES },
  item: { height: ITEM, alignItems: 'center', justifyContent: 'center' },
  time: { fontFamily: fonts.regular, fontSize: 30, lineHeight: 40, letterSpacing: -0.6, fontVariant: ['tabular-nums'], color: colors.black },
  // Ohuet viivat valitun ajan ylä- ja alapuolella.
  middle: { position: 'absolute', top: ITEM * SIDES, right: 0, left: 0, height: ITEM, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
})
