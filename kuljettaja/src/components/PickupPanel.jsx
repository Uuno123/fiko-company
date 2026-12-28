import { StyleSheet, Text } from 'react-native'
import { useRouter } from 'expo-router'
import { about } from '../lib/now'
import { colors, fonts, texts } from '../theme'
import { Facts } from './GigParts'
import HomeRow from './HomeRow'
import PeekRow from './PeekRow'
import Slider from './Slider'
import TallPanel, { HugeValue, StopName } from './TallPanel'

// "Maija V."
function shortName(name = '') {
  const [first, last] = name.trim().split(/\s+/)
  return last ? `${first} ${last[0]}.` : first
}

// Tietokannassa numero on muotoa "FIKO-0912".
const shortNumber = (number) => `#${String(number).replace(/^\D+/, '')}`

// Ravintolassa: lähes koko näyttö (käyttäjän kuva 28.12.2026). Ravintola, tilausnumero
// isolla ja säädin alhaalla. Ei noutokoodia eikä tuotteita: tilaus tunnistetaan
// numerosta, ja tuotteiden määrän voisi luulla pussien määräksi. Toimitusta ei voi perua itse, vaan apua saa tuesta.
export default function PickupPanel({ stop, now, card, pickUp }) {
  const { restaurant, dropoff, orderNumber, readyAt } = stop.gig
  const router = useRouter()
  // Näin kauan ruoan valmistumiseen.
  const waitMin = Math.max(0, Math.ceil((readyAt - now) / 60_000))
  const ready = waitMin ? { value: `${waitMin} min`, note: `valmis ${about(readyAt)}` } : { value: 'Valmis' }
  const number = shortNumber(orderNumber)
  return (
    <TallPanel card={card} peek={<PeekRow title={`Tilaus ${number}`} text={restaurant.name} {...ready} />} footer={<Slider title="Ruoka mukana" onChange={pickUp} />}>
      <Text style={texts.body}>Nouto ravintolasta</Text>
      <StopName>{restaurant.name}</StopName>
      {Boolean(restaurant.address) && <Text style={texts.body}>{restaurant.address}</Text>}

      <HugeValue label="Tilausnumero" value={number} />
      <Text style={texts.body}>{shortName(dropoff.customer)}</Text>

      <Facts
        facts={[
          ['Tila', waitMin ? 'Valmistellaan' : 'Noudettavissa'],
          ['Ruoka valmis', waitMin ? about(readyAt) : 'Nyt'],
        ]}
      />

      <Text style={[styles.heading, styles.section]}>Ongelmia toimituksessa?</Text>
      <HomeRow title="Tilauksessa on ongelma" onPress={() => router.push('/tuki/tilaus')} />
      <HomeRow line title="Asiakastuki" onPress={() => router.push('/tuki')} />
    </TallPanel>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 26 },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
})
