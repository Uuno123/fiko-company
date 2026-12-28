import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { formatEuro } from '../lib/home'
import { clock } from '../lib/now'
import { colors, fonts, texts } from '../theme'
import { Facts } from './GigParts'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import { formatKm } from './Row'
import { Button } from './ui'

const ROW = 46
// Näin monta riviä näkyy kerralla. Puolikas rivi kertoo, että lista jatkuu.
const ROWS = 3.5
const ROWS_SMALL_SCREEN = 2.5
const SMALL_SCREEN = 700
// Tummempi kuin sivujen viivat: tiiviissä listassa vaalea viiva ei erotu (käyttäjä 29.12.2026).
const LINE = '#d6d6d2'

const sum = (gigs, field) => gigs.reduce((total, gig) => total + gig[field], 0)

// "12 min" tai "2 h 5 min"
function duration(ms) {
  const minutes = Math.max(1, Math.round(ms / 60_000))
  const hours = Math.floor(minutes / 60)
  return [hours && `${hours} h`, (minutes % 60 || !hours) && `${minutes % 60} min`].filter(Boolean).join(' ')
}

// Kun kuljettaja lopettaa ajon: summa, matka, aika ja keikat siitä, kun hän
// meni ajoon (käyttäjä 28.12.2026). Paneeli pysyy pienenä: pitkä lista vierii.
// Matka on keikkojen ajettu matka, ei ajo niiden välissä.
export default function ShiftPanel({ shift, onClose }) {
  const { gigs, startedAt, endedAt } = shift
  const count = `${gigs.length} ${gigs.length === 1 ? 'toimitus' : 'toimitusta'}`
  const screen = useWindowDimensions().height
  const visible = Math.min(gigs.length, screen < SMALL_SCREEN ? ROWS_SMALL_SCREEN : ROWS)
  const total = formatEuro(sum(gigs, 'cents'))
  return (
    <Panel appear swipe headDrag={visible < gigs.length} peek={<PeekRow title="Ajo päättyi" text={count} value={total} />}>
      <PanelHead title="Ajo päättyi" text={count} />
      <Text style={texts.sum}>{total}</Text>
      <Facts
        facts={[
          ['Matka', formatKm(sum(gigs, 'km'))],
          ['Aika', duration(endedAt - startedAt)],
        ]}
      />
      <ScrollView style={[styles.list, { maxHeight: visible * ROW + 1 }]}>
        {[...gigs].reverse().map((gig, index) => (
          <View key={gig.id} accessible style={[styles.row, index > 0 && styles.line]}>
            <Text style={styles.time}>{clock(gig.at)}</Text>
            <Text style={styles.place} numberOfLines={1}>
              {gig.place}
            </Text>
            <Text style={styles.price}>{formatEuro(gig.cents)}</Text>
          </View>
        ))}
      </ScrollView>
      <Button title="Valmis" onPress={onClose} />
    </Panel>
  )
}

const styles = StyleSheet.create({
  list: { flexGrow: 0, marginTop: 18, marginBottom: 16, borderTopWidth: 1, borderTopColor: LINE },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, height: ROW },
  line: { borderTopWidth: 1, borderTopColor: LINE },
  time: { width: 44, fontFamily: fonts.regular, fontSize: 15, color: colors.gray },
  place: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  price: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
})
