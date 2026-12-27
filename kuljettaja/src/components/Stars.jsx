import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { colors } from '../theme'

const STAR = 'M12 1.6l3 7.3 7.9.6-6 5.1 1.9 7.7L12 18.1l-6.8 4.2 1.9-7.7-6-5.1 7.9-.6z'

export const Star = ({ size = 10, off = false }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={STAR} fill={off ? colors.starOff : colors.black} />
  </Svg>
)

// Viisi hyvin pientä tähteä, antamattomat vaaleina.
export default function Stars({ count }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={count === 1 ? '1 tähti' : `${count} tähteä`} style={styles.stars}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} off={n > count} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({ stars: { flexDirection: 'row', gap: 2 } })
