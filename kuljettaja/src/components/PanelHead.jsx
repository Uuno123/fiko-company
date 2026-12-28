import { StyleSheet, Text, View } from 'react-native'
import { texts } from '../theme'
import { Title } from './ui'

// Keikkapaneelien yhteinen alku (käyttäjä 28.12.2026, yhtenäinen tyyli): otsikko
// vasemmalla, pieni nappi (children) oikealla ja harmaa rivi alla.
export default function PanelHead({ title, text, dot = true, children }) {
  return (
    <View style={styles.head}>
      <View style={styles.row}>
        <View style={styles.fill}>
          <Title thin dot={dot} lines={1}>{title}</Title>
        </View>
        {children}
      </View>
      <Text style={styles.text}>{text}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  head: { marginBottom: 14 },
  // Yhtä korkea myös ilman nappia.
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44 },
  fill: { flex: 1 },
  text: { ...texts.body, marginTop: 2 },
})
