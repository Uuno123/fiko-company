import { useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, GUTTER } from '../theme'
import Back, { BACK_BAR, BELOW } from './Back'

// Valikon sivut: takaisin-nuoli ja otsikko vierekkäin. Otsikko vierii pois
// sisällön mukana, nuoli pysyy vasemmassa yläkulmassa (käyttäjä 27.12.2026).
// right: tieto otsikon rivin oikeassa reunassa.
// below: rivi otsikon alla, jää näkyviin. onScrollTo(y) kertoo vierityksen.
export default function Page({ title, right, below, scrollRef, onScrollTo, children }) {
  const insets = useSafeAreaInsets()
  const [scrollY] = useState(() => new Animated.Value(0))
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: true,
    listener: ({ nativeEvent }) => onScrollTo?.(nativeEvent.contentOffset.y),
  })
  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + BACK_BAR + (below ? BELOW : 0), paddingBottom: insets.bottom + 24 }]}
      >
        {children}
      </Animated.ScrollView>
      <Back title={title} right={right} scrollY={scrollY} below={below} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, gap: 20, paddingHorizontal: GUTTER },
})
