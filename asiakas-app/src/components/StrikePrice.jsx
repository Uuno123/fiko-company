import { StyleSheet, Text } from 'react-native'
import { colors, fonts } from '../theme'

// Vanha hinta yliviivattuna (käyttäjän pyyntö 17.11.2026). Vain tekstin oma
// yliviivaus: itse piirretty viiva osui puhelimella numeroiden alareunaan ja
// näytti alleviivaukselta (käyttäjä 15.12.2026). Inter piirtää yliviivauksen
// oikein numeroiden keskelle.
export default function StrikePrice({ children, size = 12.5, color = colors.textMuted, style }) {
  return <Text style={[styles.text, { fontSize: size, color }, style]}>{children}</Text>
}

const styles = StyleSheet.create({
  text: {
    fontFamily: fonts.medium,
    textDecorationLine: 'line-through',
    textDecorationStyle: 'solid',
    textDecorationColor: colors.textMuted,
  },
})
