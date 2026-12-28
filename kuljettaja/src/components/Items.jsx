import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

// "2 Pad thai kanalla, 1 Mangolassi". Sitova väli: määrä ei jää yksin rivin loppuun.
export const itemsText = (items) => items.map(({ quantity, name }) => `${quantity}\u00a0${name}`).join(', ')

// "5 tuotetta"
export function countText(items) {
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0)
  return count === 1 ? '1 tuote' : `${count} tuotetta`
}

// Tilauksen tuotteet allekkain.
export default function Items({ items }) {
  return items.map((item) => (
    <View key={item.name} style={styles.item}>
      <Text style={styles.quantity}>{item.quantity}</Text>
      <Text style={styles.name}>{item.name}</Text>
    </View>
  ))
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 12, paddingVertical: 3 },
  quantity: { minWidth: 14, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.black },
  name: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.black },
})
