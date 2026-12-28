import { StyleSheet, Text, View } from 'react-native'
import { formatEuro } from '../lib/home'
import { colors, fonts, texts } from '../theme'

// Sivun iso summa, sen yläpuolella mistä ajasta se on ja alla pieni selite. Ei
// laatikkoa ympärillä (käyttäjä 28.12.2026). children: nappi ajan nimen (label)
// tilalla, kun aikaa voi vaihtaa. value: muu iso luku kuin eurot.
export default function SumHead({ label, cents, value = formatEuro(cents), note, children }) {
  return (
    <View style={styles.head}>
      {children ?? <Text style={styles.small}>{label}</Text>}
      <Text style={texts.sum}>{value}</Text>
      {note && <Text style={[styles.small, styles.note]}>{note}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  head: { gap: 2, marginTop: 8 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  note: { marginTop: 4 },
})
