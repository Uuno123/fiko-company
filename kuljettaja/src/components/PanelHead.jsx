import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'
import { Title } from './ui'

// Keikkapaneelien yhteinen alku (käyttäjä 28.12.2026, yhtenäinen tyyli): otsikko
// vasemmalla, pieni nappi (children) oikealla ja harmaa rivi alla. strong: rivin
// lihavoitu alku.
export default function PanelHead({ title, strong, text, children }) {
  return (
    <View style={styles.head}>
      <View style={styles.row}>
        <View style={styles.fill}>
          <Title lines={1}>{title}</Title>
        </View>
        {children}
      </View>
      <Text style={styles.text}>
        {strong && <Text style={styles.strong}>{strong}</Text>}
        {strong && text ? `, ${text}` : text}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  head: { marginBottom: 14 },
  // Yhtä korkea myös ilman nappia.
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 44 },
  fill: { flex: 1 },
  text: { marginTop: 2, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  strong: { fontFamily: fonts.bold, color: colors.black },
})
