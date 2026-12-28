import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { colors, fonts, GUTTER, texts } from '../theme'

// Kevyt rivi Woltin kuriirisovelluksen tapaan (käyttäjä 28.12.2026): nimi,
// harmaa arvo ja ohut viiva näytön reunasta reunaan. text: harmaa selite nimen
// alla. onPress: rivi aukeaa, ja päässä on nuoli. label: ruudunlukijalle, jos arvo
// ei kerro yksin tarpeeksi. lines: selitteen rivit, 0 = kaikki.
export default function PlainRow({ title, text, value, label, lines = 1, onPress }) {
  const Box = onPress ? Pressable : View
  return (
    <Box
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      style={onPress ? ({ pressed }) => [styles.row, pressed && styles.pressed] : styles.row}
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
      {onPress && <ChevronRight size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />}
    </Box>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 70, marginHorizontal: -GUTTER, paddingVertical: 12, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  main: { flex: 1, gap: 2 },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  chevron: { marginRight: -7 },
  pressed: { opacity: 0.6 },
})
