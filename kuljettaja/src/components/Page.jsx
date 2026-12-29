import { useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, GUTTER } from '../theme'
import Back, { BACK_BAR } from './Back'

// Valikon sivut: takaisin-nuoli ja otsikko vierekkäin. Rivi pysyy paikallaan, ja
// sisältö vierii sen alle kaikilla sivuilla (käyttäjä 28.12.2026: yhtenäinen tyyli).
// fallback: minne nuoli vie, jos edellistä sivua ei ole.
export default function Page({ title, fallback, scrollRef, children }) {
  const insets = useSafeAreaInsets()
  const [scrollY] = useState(() => new Animated.Value(0))
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })
  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + BACK_BAR, paddingBottom: insets.bottom + 24 }]}
      >
        {children}
      </Animated.ScrollView>
      <Back title={title} fallback={fallback} scrollY={scrollY} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, gap: 20, paddingHorizontal: GUTTER },
})
