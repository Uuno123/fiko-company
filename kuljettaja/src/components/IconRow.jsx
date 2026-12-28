import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts } from '../theme'
import SolidIcon from './SolidIcon'

// Etusivun paneelin rivi (käyttäjä 28.12.2026): ikoni, nimi ja lyhyt arvo
// oikealla. Ei selitteitä eikä nuolia.
export default function IconRow({ icon, title, value, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <SolidIcon name={icon} size={21} />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {value && <Text style={styles.value}>{value}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52 },
  title: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.black },
  value: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  pressed: { opacity: 0.6 },
})
