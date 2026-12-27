import { useState } from 'react'
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { travelMinutes } from '../../../frontend/src/lib/deliveryTime'
import { useScreenAwake } from '../lib/awake'
import { formatEuro } from '../lib/home'
import { openRoute } from '../lib/navigation'
import { clock } from '../lib/now'
import { callPhone, formatPhone } from '../lib/phone'
import { useSession } from '../lib/session'
import { colors, fonts } from '../theme'
import ExtraCard from './ExtraCard'
import Items from './Items'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import Row, { formatDistance } from './Row'
import { Button, Pill } from './ui'

const CODE_LENGTH = 4

// Aika ja matka seuraavaan pysähdykseen. Kartta mittaa jäljellä olevan matkan
// katuja pitkin (left), siihen asti käytetään arviota.
function legLeft(stop, left, now, vehicle) {
  const measured = left?.id === stop.id
  if (measured && !left.meters) return { arrived: true }
  const km = measured ? left.meters / 1000 : stop.km
  const minutes = measured ? travelMinutes(km, vehicle, 1) : stop.arriveMin
  return { minutes, distance: formatDistance(km), at: clock(now + minutes * 60_000) }
}

const legPeek = ({ arrived, minutes, distance, at }) => (arrived ? { value: 'Perillä' } : { value: `${minutes} min`, note: [distance, at].filter(Boolean).join(', ') })

// "4 min, 1,6 km, perillä 17.05" ja reitti karttasovellukseen.
function LegHead({ title, leg, onRoute }) {
  return (
    <PanelHead
      title={title}
      strong={leg.arrived ? 'Olet perillä' : `${leg.minutes} min`}
      text={leg.arrived ? '' : [leg.distance, `perillä ${leg.at}`].filter(Boolean).join(', ')}
    >
      <Pill title="Avaa reitti" onPress={onRoute} />
    </PanelHead>
  )
}

function ToRestaurant({ stop, leg, now, card, extra, added, arrive, onRoute }) {
  const { restaurant, bidCents, readyAt } = stop.gig
  return (
    <Panel
      appear
      swipe
      card={card}
      lowerFor={(extra ?? added)?.id}
      peek={<PeekRow title="Hae ruoka" text={restaurant.name} {...legPeek(leg)} />}
    >
      <LegHead title="Hae ruoka" leg={leg} onRoute={onRoute} />
      <View style={styles.box}>
        <Row
          title={restaurant.name}
          text={[restaurant.address, readyAt > now ? `ruoka valmis ${clock(readyAt)}` : 'ruoka on valmis'].filter(Boolean).join(', ')}
          value={formatEuro(bidCents)}
          note="sovittu"
          lines={2}
          last
        />
      </View>
      <Button title="Olen ravintolassa" onPress={arrive} />
    </Panel>
  )
}

// Ravintola antaa koodin, kun ruoka on kuljettajalla (order_pickup_code).
function AtRestaurant({ stop, now, card, pickUp }) {
  const [code, setCode] = useState('')
  const [wrong, setWrong] = useState(false)
  const { restaurant, orderNumber, items, readyAt } = stop.gig
  // Näin kauan ruoan valmistumiseen.
  const waitMin = Math.max(0, Math.ceil((readyAt - now) / 60_000))
  const ready = waitMin ? { value: `${waitMin} min`, note: `valmis ${clock(readyAt)}` } : { value: 'Valmis' }
  return (
    <Panel appear swipe card={card} peek={<PeekRow title="Nouda tilaus" text={restaurant.name} {...ready} />}>
      <PanelHead title="Nouda tilaus" strong={ready.value} text={[ready.note, `tilaus ${orderNumber}`].filter(Boolean).join(', ')} />
      <ScrollView style={[styles.box, styles.items]} contentContainerStyle={styles.itemsContent} accessibilityLabel={`Tuotteet, ${restaurant.name}`}>
        <Items items={items} />
      </ScrollView>
      <TextInput
        value={code}
        onChangeText={(text) => {
          setCode(text.replace(/\D/g, ''))
          setWrong(false)
        }}
        keyboardType="number-pad"
        maxLength={CODE_LENGTH}
        placeholder="Noutokoodi"
        placeholderTextColor={colors.gray}
        accessibilityLabel="Noutokoodi"
        style={[styles.code, code !== '' && styles.typed]}
      />
      <Text style={[styles.hint, wrong && styles.error]}>{wrong ? 'Väärä koodi. Kysy se ravintolasta uudelleen.' : 'Saat koodin ravintolasta.'}</Text>
      <Button title="Ruoka on mukana" disabled={code.length !== CODE_LENGTH} onPress={() => setWrong(!pickUp(code))} />
    </Panel>
  )
}

function ToCustomer({ stop, leg, deliver, onRoute }) {
  const { dropoff, bidCents } = stop.gig
  return (
    <Panel appear swipe peek={<PeekRow title="Vie asiakkaalle" text={dropoff.address} {...legPeek(leg)} />}>
      <LegHead title="Vie asiakkaalle" leg={leg} onRoute={onRoute} />
      <View style={styles.box}>
        <Row
          title={dropoff.address}
          text={dropoff.notes}
          value={formatEuro(bidCents)}
          note="sovittu"
          lines={2}
        />
        <Row title={dropoff.customer} text={formatPhone(dropoff.phone)} last>
          <Pill title="Soita" label={`Soita: ${dropoff.customer}`} onPress={() => callPhone(dropoff.phone)} />
        </Row>
      </View>
      <Button title="Toimitettu" onPress={deliver} />
    </Panel>
  )
}

function Done({ trip, finish }) {
  return (
    <Panel appear>
      <PanelHead title={trip.length > 1 ? 'Molemmat toimitettu' : 'Toimitettu'} text="Koko summa on sinun." />
      <Text style={styles.sum}>{formatEuro(trip.reduce((sum, gig) => sum + gig.bidCents, 0))}</Text>
      <Button title="Jatka" onPress={finish} />
    </Panel>
  )
}

// Sovitun keikan ajo: hae ruoka, noutokoodi, vie asiakkaalle, valmis.
export default function DrivePanel(props) {
  const { courier } = useSession()
  // Näyttö ei sammu kesken ajon.
  useScreenAwake()
  const { stops, stage, extra, added } = props
  if (stage === 'done') return <Done {...props} />

  const stop = stops[0]
  const key = `${stop.gig.id}-${stop.gig.status}`
  const offered = extra ?? added
  const card = offered && <ExtraCard key={`${offered.id}-${offered.status}`} {...props} gig={offered} added={offered === added} />
  const leg = legLeft(stop, props.left, props.now, courier.vehicle)
  const shared = { ...props, stop, leg, card, onRoute: () => openRoute(stop.point, courier.vehicle) }
  if (stop.kind === 'dropoff') return <ToCustomer key={key} {...shared} />
  return stop.gig.status === 'atRestaurant' ? <AtRestaurant key={key} {...shared} /> : <ToRestaurant key={key} {...shared} />
}

const styles = StyleSheet.create({
  box: { marginBottom: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  items: { flexGrow: 0, maxHeight: 150 },
  itemsContent: { paddingVertical: 10 },
  code: {
    height: 56,
    paddingHorizontal: 24,
    borderRadius: 28,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.black,
    backgroundColor: colors.fill,
    outlineStyle: 'none',
  },
  typed: { fontFamily: fonts.bold, fontSize: 24, letterSpacing: 8 },
  hint: { marginTop: 8, marginBottom: 14, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  error: { color: colors.error },
  sum: { marginBottom: 18, fontFamily: fonts.bold, fontSize: 36, lineHeight: 48, letterSpacing: -1.4, color: colors.black },
})
