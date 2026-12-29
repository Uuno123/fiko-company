import { StyleSheet, Text, View } from 'react-native'
import { splitAddress } from '../lib/address'
import { colors, fonts, texts } from '../theme'
import { Facts } from './GigParts'

function Line({ label, children }) {
  return (
    <View style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.main}>{children}</View>
    </View>
  )
}

// Nouto ja toimitus allekkain (käyttäjä 30.12.2026). Ennen hyväksyntää asiakkaasta
// kerrotaan vain alue. Matka ja aika vierekkäin alla (facts). tight: matala näyttö, pitkät tekstit yhdelle riville.
export default function Stops({ restaurant, itemsText, area, facts, tight }) {
  const lines = tight ? 1 : 2
  const { street } = splitAddress(restaurant.address)
  return (
    <View style={[styles.stops, tight && styles.tight]}>
      <Line label="Nouto">
        <Text style={styles.name} numberOfLines={lines}>
          {restaurant.name}
        </Text>
        {/* Pitkä osoite lyhenee matalalla näytöllä, tuotemäärä näkyy aina. */}
        {tight && street ? (
          <View style={styles.place}>
            <Text style={[styles.gray, styles.address]} numberOfLines={1}>
              {street}
            </Text>
            <Text style={[styles.gray, styles.count]} numberOfLines={1}>{`, ${itemsText}`}</Text>
          </View>
        ) : (
          <Text style={styles.gray}>{[street, itemsText].filter(Boolean).join(', ')}</Text>
        )}
      </Line>
      <Line label="Toimitus">
        <Text style={styles.value} numberOfLines={1}>
          {area || 'Lähialue'}
        </Text>
      </Line>
      <Facts facts={facts} />
    </View>
  )
}

const styles = StyleSheet.create({
  stops: { gap: 10, marginTop: 18, marginBottom: 20 },
  tight: { gap: 5, marginTop: 10, marginBottom: 12 },
  line: { flexDirection: 'row' },
  label: { ...texts.small, width: 78, lineHeight: 26 },
  main: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, letterSpacing: -0.3, color: colors.black },
  place: { flexDirection: 'row' },
  address: { flexShrink: 1 },
  count: { flexShrink: 0 },
  gray: { ...texts.small, lineHeight: 21 },
  value: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 26, letterSpacing: -0.2, color: colors.black },
})
