import { StyleSheet, Text, View } from 'react-native'
import { ratingOf, ratingText } from '../lib/reviews'
import { colors, fonts } from '../theme'
import { Star } from './Stars'

// Otsikon rivin loppuun: "★ 4,9 (120)". Ei mitään ennen ensimmäistä arvostelua.
export default function Rating({ courier }) {
  const rating = ratingOf(courier)
  if (!rating) return null
  return (
    <View accessible accessibilityLabel={ratingText(courier)} style={styles.rating}>
      <Star size={12} />
      <Text style={styles.average}>{rating.average}</Text>
      <Text style={styles.count}>({rating.count})</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  rating: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  average: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
  count: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
})
