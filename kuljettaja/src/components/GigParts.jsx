import { StyleSheet, Text, View } from 'react-native'
import { fonts, colors, texts } from '../theme'

// Keikan näkymien yhteiset osat tarjouksesta perille (käyttäjän kuva 28.12.2026):
// ei viivoja, isot välit.

// Iso luku ja harmaa selite sen alla. children: nappi oikealla.
export function BigHead({ value, text, children }) {
  return (
    <View>
      <View style={styles.row}>
        <Text style={[texts.big, styles.fill]} numberOfLines={1} accessibilityRole="header">
          {value}
        </Text>
        {children}
      </View>
      <Text style={styles.told}>{text}</Text>
    </View>
  )
}

// Tiedot vierekkäin: [[otsikko, arvo]]. large: arvot isolla ja otsikot tummempina.
export function Facts({ facts, large = false }) {
  return (
    <View style={styles.facts}>
      {facts.map(([label, value]) => (
        <View key={label} accessible style={[styles.fact, large && styles.fit]}>
          <Text style={large ? texts.smallNote : texts.small}>{label}</Text>
          <Text style={[styles.value, large && styles.large]}>{value}</Text>
        </View>
      ))}
    </View>
  )
}

// Paikan nimi, harmaa rivi ja enintään kaksi tietoa vierekkäin (facts). mark: merkki ennen nimeä.
export function Place({ title, text, mark, facts = [], children }) {
  return (
    <View style={styles.place}>
      <View style={styles.title}>
        {mark}
        <Text style={[styles.name, styles.fill]} numberOfLines={2}>
          {title}
        </Text>
      </View>
      {Boolean(text) && (
        <Text style={styles.gray} numberOfLines={5}>
          {text}
        </Text>
      )}
      {facts.length > 0 && <Facts facts={facts} />}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  // Yhtä korkea myös ilman nappia.
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  fill: { flex: 1 },
  told: { ...texts.body, marginTop: 4 },
  place: { marginTop: 22, marginBottom: 22 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
  gray: { ...texts.body, marginTop: 1 },
  facts: { flexDirection: 'row', gap: 16, marginTop: 16 },
  fact: { flex: 1 },
  // Pitkä ovikoodi saa leveämmän sarakkeen eikä katkea.
  fit: { flexBasis: 'auto' },
  value: { marginTop: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
  large: { fontSize: 22, lineHeight: 29, letterSpacing: -0.5 },
})
