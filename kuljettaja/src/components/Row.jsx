import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts, GUTTER, texts } from '../theme'

// "7,3 km", isoista luvuista ilman desimaalia "1 209 km".
const WHOLE_FROM_KM = 100
const kmText = (km) => (km < WHOLE_FROM_KM ? km.toFixed(1).replace('.', ',') : String(Math.round(km)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'))
export const formatKm = (km) => (km == null ? '' : `${kmText(km)} km`)

// Lyhyt matka metreinä, muuten kilometreinä.
export const formatDistance = (km) => (km != null && km < 1 ? `${Math.round(km * 1000)} m` : formatKm(km))

// Keikkapaneelin rivi, sama tyyli kuin PlainRow: vasemmalla nimi ja selite, oikealla arvo ja sen selite.
// children: nappi rivin päässä. number: sama numero kuin kartan merkissä. strongNote: vaatii kuljettajan huomion.
export default function Row({ number, title, text, value, note, strongNote = false, lines = 1, onPress, children }) {
  const Box = onPress ? Pressable : View
  return (
    <Box
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={onPress ? ({ pressed }) => [styles.row, pressed && styles.pressed] : styles.row}
    >
      {number != null && <Text style={styles.number}>{number}</Text>}
      <View style={styles.main}>
        <Text style={texts.row} numberOfLines={lines}>
          {title}
        </Text>
        <Text style={texts.small} numberOfLines={lines}>
          {text}
        </Text>
      </View>
      {value != null && (
        <View style={styles.side}>
          <Text style={styles.value}>{value}</Text>
          {note != null && <Text style={[texts.small, strongNote && styles.strongNote]}>{note}</Text>}
        </View>
      )}
      {children}
    </Box>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 70, marginHorizontal: -GUTTER, paddingVertical: 12, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  number: { width: 14, fontFamily: fonts.bold, fontSize: 18, color: colors.black },
  main: { flex: 1, gap: 2 },
  side: { alignItems: 'flex-end', gap: 2 },
  value: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.gray },
  strongNote: { fontFamily: fonts.semibold, color: colors.black },
  pressed: { opacity: 0.6 },
})
