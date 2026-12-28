import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

// Matalan paneelin rivi: otsikko ja selite, oikealla napit tai kellonaika.
export default function PeekRow({ title, text, value, note, lines = 1, children }) {
  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
          <Text style={styles.dot}>.</Text>
        </Text>
        <Text style={styles.text} numberOfLines={lines}>
          {text}
        </Text>
      </View>
      {value != null && (
        <View style={styles.side}>
          <Text style={styles.title}>{value}</Text>
          {note && <Text style={styles.text}>{note}</Text>}
        </View>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  main: { flex: 1, gap: 2 },
  side: { alignItems: 'flex-end', gap: 2 },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.5, color: colors.black },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  dot: { color: colors.red },
})
