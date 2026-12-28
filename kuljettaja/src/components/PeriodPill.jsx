import { Pressable, StyleSheet, Text } from 'react-native'
import { ChevronDown } from 'lucide-react-native'
import { colors, fonts } from '../theme'

// Sivun suodatin summan yläpuolella: valittu aika ja nuoli alas.
export default function PeriodPill({ title, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, vaihda`} style={({ pressed }) => [styles.period, pressed && styles.pressed]}>
      <Text style={styles.text}>{title}</Text>
      <ChevronDown size={18} strokeWidth={2.4} color={colors.black} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  period: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, height: 42, marginBottom: 10, paddingLeft: 18, paddingRight: 13, borderRadius: 21, backgroundColor: colors.fill },
  text: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.black },
  pressed: { opacity: 0.6 },
})
