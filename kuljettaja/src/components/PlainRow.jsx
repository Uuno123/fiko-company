import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { colors, fonts, GUTTER, texts } from '../theme'

// Kevyt rivi Woltin kuriirisovelluksen tapaan (käyttäjä 28.12.2026): nimi,
// harmaa arvo ja ohut viiva näytön reunasta reunaan. text: harmaa selite nimen
// alla. onPress: rivi aukeaa, ja päässä on nuoli. label: ruudunlukijalle, jos arvo
// ei kerro yksin tarpeeksi. lines: selitteen rivit, 0 = kaikki. inset: viiva on
// vain tekstin levyinen, kun reuna on kaareva. last: ei viivaa alla. mark:
// kuva ennen nuolta.
export default function PlainRow({ title, text, value, label, lines = 1, inset, last, mark, onPress }) {
  const Box = onPress ? Pressable : View
  const row = [styles.row, inset && styles.inset, last && styles.last]
  return (
    <Box
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      style={onPress ? ({ pressed }) => [row, pressed && styles.pressed] : row}
    >
      <View style={styles.main}>
        <Text style={texts.row} numberOfLines={1}>
          {title}
        </Text>
        {Boolean(text) && (
          <Text style={texts.small} numberOfLines={lines}>
            {text}
          </Text>
        )}
      </View>
      {value != null && <Text style={styles.value}>{value}</Text>}
      {mark}
      {onPress && <ChevronRight size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />}
    </Box>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 70, marginHorizontal: -GUTTER, paddingVertical: 12, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  inset: { marginHorizontal: 0, paddingHorizontal: 0, borderColor: colors.starOff },
  last: { borderBottomWidth: 0 },
  main: { flex: 1 },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  chevron: { marginRight: -7 },
  pressed: { opacity: 0.6 },
})
