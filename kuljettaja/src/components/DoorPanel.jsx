import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Phone } from 'lucide-react-native'
import { dropoffDetails } from '../lib/address'
import { callPhone } from '../lib/phone'
import { colors, fonts, texts } from '../theme'
import Badge from './Badge'
import { Facts } from './GigParts'
import Slider from './Slider'
import TallPanel, { HugeValue, StopName } from './TallPanel'
import { RoundButton } from './ui'

// Matkalla asiakkaalle (käyttäjä 28.12.2026): kaikki heti koko näytöllä, ja paneelin
// saa vedettyä alas kartan tieltä. Ei välivaihetta: ainoa säädin on "Toimitettu".
// Porras ja asunto isolla, ovelle vai käteen ja asiakkaan ohjeet, vain ne tiedot,
// jotka asiakas on antanut. legText: "Asiakkaalle 4 min, perillä 22.51".
export default function DoorPanel({ stop, peek, arrived, legText, badge, deliver, mapsButton }) {
  const [small, setSmall] = useState(false)
  // Perillä paneeli nousee itse, koska ovea ja ohjeita tarvitaan juuri silloin.
  const [seenArrived, setSeenArrived] = useState(arrived)
  if (arrived !== seenArrived) {
    setSeenArrived(arrived)
    if (arrived) setSmall(false)
  }
  const { dropoff } = stop.gig
  const { street, area, staircase, floor, apartment, doorCode, atDoor, wish } = dropoffDetails(dropoff)
  const facts = [
    ['Kerros', floor],
    ['Ovikoodi', doorCode],
  ].filter(([, value]) => value)
  return (
    <TallPanel peek={peek} small={small} onSmall={setSmall} footer={<Slider title="Toimitettu" onChange={deliver} />}>
      {badge}
      <View style={styles.row}>
        <View style={styles.fill}>
          <Text style={texts.note}>{legText}</Text>
          <StopName>{street}</StopName>
          <Text style={texts.note}>{area}</Text>
        </View>
        {mapsButton}
      </View>

      {Boolean(apartment) && <HugeValue label={staircase ? 'Porras ja asunto' : 'Asunto'} value={[staircase, apartment].filter(Boolean).join(' ')} />}
      {facts.length > 0 && <Facts large facts={facts} />}

      <View style={styles.way}>
        <Badge large icon={atDoor ? 'house' : 'person'} title={atDoor ? 'Jätä ovelle' : 'Anna käteen'} color={colors.black} />
      </View>
      {Boolean(wish) && (
        <>
          {/* Sama otsikko kuin asiakkaan kentässä kassalla. */}
          <Text style={[texts.smallNote, styles.label]}>Ohjeet kuljettajalle</Text>
          <Text style={styles.wish}>{wish}</Text>
        </>
      )}

      {/* Sama pyöreä soittonappi kuin ravintolalla (käyttäjän valinta demoista 30.12.2026). */}
      <View style={[styles.row, styles.customer]}>
        <View style={styles.fill}>
          <Text style={styles.customerName} numberOfLines={1}>
            {dropoff.customer}
          </Text>
          <Text style={texts.smallNote}>Asiakas</Text>
        </View>
        <RoundButton Icon={Phone} label={`Soita: ${dropoff.customer}`} onPress={() => callPhone(dropoff.phone)} />
      </View>
    </TallPanel>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fill: { flex: 1 },
  way: { marginTop: 26 },
  label: { marginTop: 12 },
  wish: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
  customer: { marginTop: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  customerName: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
})
