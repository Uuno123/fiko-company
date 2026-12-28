import { Pressable, StyleSheet, Text } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { colors, fonts } from '../theme'

// Etusivun paneelin rivi (käyttäjä 28.12.2026): nimi, arvo ja harmaa nuoli, ei
// ikonia. Tekstit kuten ensimmäisellä etusivulla. muted: arvoa ei ole vielä asetettu.
// line: ohut viiva rivin yläreunassa, eli rivien väleissä.
export default function HomeRow({ title, value, muted = false, line = false, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.row, line && styles.line, pressed && styles.pressed]}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {value && <Text style={[styles.value, muted && styles.muted]}>{value}</Text>}
      <ChevronRight size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  title: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  value: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  muted: { color: colors.gray },
  chevron: { marginRight: -7 },
  pressed: { opacity: 0.5 },
})
