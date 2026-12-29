import { useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { colors, fonts, GUTTER, texts } from '../theme'
import Panel from './Panel'

// Lähes koko näytön näkymä pysähdyksellä (käyttäjän kuva 28.12.2026): ravintolassa
// ja matkalla asiakkaalle. Sisältö vierii, ja säädin (footer) pysyy alhaalla.
// small, onSmall: kuten Panelissa.
export default function TallPanel({ card, peek, small, onSmall, footer, children }) {
  const [room, setRoom] = useState(0)
  const [length, setLength] = useState(0)
  return (
    <Panel appear swipe tall headDrag={length > room + 1} card={card} peek={peek} small={small} onSmall={onSmall}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} onLayout={(event) => setRoom(event.nativeEvent.layout.height)} onContentSizeChange={(_width, height) => setLength(height)}>
        {children}
      </ScrollView>
      {footer}
    </Panel>
  )
}

export function StopName({ children }) {
  return (
    <Text style={styles.name} numberOfLines={2} accessibilityRole="header">
      {children}
    </Text>
  )
}

// Se yksi tieto, jota tarvitaan nyt: tilausnumero tai porras ja asunto.
export function HugeValue({ label, value }) {
  return (
    <>
      <Text style={[texts.note, styles.section]}>{label}</Text>
      <Text style={styles.huge} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </>
  )
}

const styles = StyleSheet.create({
  scroll: { flex: 1, marginHorizontal: -GUTTER, marginBottom: 12 },
  content: { paddingTop: 6, paddingBottom: 4, paddingHorizontal: GUTTER },
  name: { marginTop: 1, fontFamily: fonts.bold, fontSize: 22, lineHeight: 29, letterSpacing: -0.6, color: colors.black },
  section: { marginTop: 26 },
  huge: { fontFamily: fonts.semibold, fontSize: 68, lineHeight: 80, letterSpacing: -2.5, color: colors.black },
})
