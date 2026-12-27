import { StyleSheet, Text, View } from 'react-native'
import { dayName } from '../lib/dates'
import { colors, fonts } from '../theme'
import Stars from './Stars'

// Yksi arvostelu: nimi, hyvin pienet tähdet ja päivä, alla kommentti.
export default function Review({ name, stars, comment, at }) {
  return (
    <View style={styles.review}>
      <View style={styles.row}>
        {name && (
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        )}
        <Stars count={stars} />
        <Text style={styles.day}>{dayName(at)}</Text>
      </View>
      {comment !== '' && <Text style={styles.comment}>{comment}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  review: { gap: 5, paddingVertical: 20, borderTopWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, letterSpacing: -0.2, color: colors.black },
  day: { marginLeft: 'auto', fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  comment: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.black },
})
