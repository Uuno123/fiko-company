import { StyleSheet, Text, View } from 'react-native'
import { fonts, colors, texts } from '../theme'

// Keikan näkymien yhteiset osat tarjouksesta perille (käyttäjän kuva 28.12.2026):
// ei viivoja, isot välit.

// Iso luku ja harmaa selite sen alla. children: nappi oikealla.
// huge: tilausnumero, jonka ravintolassa näkee kauempaakin.
export function BigHead({ value, text, huge = false, children }) {
  return (
    <View>
      <View style={styles.row}>
        <Text style={[texts.big, huge && styles.huge, styles.fill]} numberOfLines={1} accessibilityRole="header">
          {value}
        </Text>
        {children}
      </View>
      <Text style={styles.told}>{text}</Text>
    </View>
  )
}

// Paikan nimi, harmaa rivi ja enintään kaksi tietoa vierekkäin.
// facts: [[otsikko, arvo]]
export function Place({ title, text, facts = [], children }) {
  return (
    <View style={styles.place}>
      <Text style={styles.name} numberOfLines={2}>
        {title}
      </Text>
      {Boolean(text) && (
        <Text style={styles.gray} numberOfLines={2}>
          {text}
        </Text>
      )}
      {facts.length > 0 && (
        <View style={styles.facts}>
          {facts.map(([label, value]) => (
            <View key={label} accessible style={styles.fact}>
              <Text style={texts.small}>{label}</Text>
              <Text style={styles.value}>{value}</Text>
            </View>
          ))}
        </View>
      )}
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  // Yhtä korkea myös ilman nappia.
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 48 },
  fill: { flex: 1 },
  huge: { fontSize: 60, lineHeight: 70, letterSpacing: -2 },
  told: { ...texts.body, marginTop: 4 },
  place: { marginTop: 22, marginBottom: 22 },
  name: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
  gray: { ...texts.body, marginTop: 1 },
  facts: { flexDirection: 'row', gap: 16, marginTop: 16 },
  fact: { flex: 1 },
  value: { marginTop: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
})
