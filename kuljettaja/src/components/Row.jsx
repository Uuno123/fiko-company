import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

export const formatKm = (km) => (km == null ? '' : `${km.toFixed(1).replace('.', ',')} km`)

// Lyhyt matka metreinä, muuten kilometreinä.
export const formatDistance = (km) => (km != null && km < 1 ? `${Math.round(km * 1000)} m` : formatKm(km))

// Rivi: vasemmalla nimi ja selite, oikealla arvo ja sen selite.
// children: nappi rivin päässä. number: sama numero kuin kartan merkissä. strongNote: vaatii kuljettajan huomion.
export default function Row({ number, title, text, value, note, strongNote = false, last = false, lines = 1, onPress, children }) {
  const Box = onPress ? Pressable : View
  const base = [styles.row, !last && styles.divider]
  return (
    <Box
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={onPress ? ({ pressed }) => [...base, pressed && styles.pressed] : base}
    >
      {number != null && <Text style={styles.number}>{number}</Text>}
      <View style={styles.main}>
        <Text style={styles.strong} numberOfLines={lines}>
          {title}
        </Text>
        <Text style={styles.small} numberOfLines={lines}>
          {text}
        </Text>
      </View>
      {value != null && (
        <View style={styles.side}>
          <Text style={styles.strong}>{value}</Text>
          <Text style={[styles.small, strongNote && styles.strongNote]}>{note}</Text>
        </View>
      )}
      {children}
    </Box>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 70, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  number: { width: 14, fontFamily: fonts.bold, fontSize: 18, color: colors.black },
  main: { flex: 1, gap: 3 },
  side: { alignItems: 'flex-end', gap: 3 },
  small: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
  strong: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  strongNote: { fontFamily: fonts.semibold, color: colors.black },
  pressed: { opacity: 0.6 },
})
