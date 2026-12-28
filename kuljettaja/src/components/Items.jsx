import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { colors, fonts, rowsBox, texts } from '../theme'

// Avattu lista näyttää näin monta riviä, loput vierittämällä: matalalla
// puhelimella vähemmän, jotta hinta ja nappi pysyvät ruudulla.
const ROW = 28
const LOW_SCREEN = 760

// "2 Pad thai kanalla, 1 Mangolassi". Sitova väli: määrä ei jää yksin rivin loppuun.
export const itemsText = (items) => items.map(({ quantity, name }) => `${quantity}\u00a0${name}`).join(', ')

// Tilauksen tuotteet allekkain.
export default function Items({ items }) {
  return items.map((item) => (
    <View key={item.name} style={styles.item}>
      <Text style={styles.quantity}>{item.quantity}</Text>
      <Text style={styles.name}>{item.name}</Text>
    </View>
  ))
}

// Tarjouksessa vain tuotteiden määrä; lista tulee napauttamalla (käyttäjä 27.12.2026).
export function ItemsRow({ items, readyMin }) {
  const [open, setOpen] = useState(false)
  const { height } = useWindowDimensions()
  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const Chevron = open ? ChevronUp : ChevronDown
  return (
    <View style={styles.box}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityHint={open ? 'Sulje tuotteet' : 'Näytä kaikki tuotteet'}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.main}>
          <Text style={texts.row}>{count === 1 ? '1 tuote' : `${count} tuotetta`}</Text>
          <Text style={texts.small}>{`Ruoka valmis noin ${readyMin} min päästä`}</Text>
        </View>
        <Chevron size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />
      </Pressable>
      {open && (
        <ScrollView style={[styles.list, { maxHeight: ROW * (height < LOW_SCREEN ? 3.5 : 6.5) }]}>
          <Items items={items} />
        </ScrollView>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { ...rowsBox, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 70, paddingVertical: 12 },
  main: { flex: 1, gap: 2 },
  chevron: { marginRight: -7 },
  list: { flexGrow: 0, marginBottom: 12 },
  item: { flexDirection: 'row', gap: 12, paddingVertical: 3 },
  quantity: { minWidth: 14, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.black },
  name: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  pressed: { opacity: 0.6 },
})
