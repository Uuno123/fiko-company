import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { travelMinutes } from '../../../frontend/src/lib/deliveryTime'
import { useScreenAwake } from '../lib/awake'
import { formatEuro } from '../lib/home'
import { openRoute } from '../lib/navigation'
import { clock } from '../lib/now'
import { callPhone } from '../lib/phone'
import { useSession } from '../lib/session'
import { colors, fonts, texts } from '../theme'
import ExtraCard from './ExtraCard'
import { BigHead, Place } from './GigParts'
import GoogleMapsIcon from './GoogleMapsIcon'
import Items, { countText } from './Items'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import { formatDistance } from './Row'
import Slider from './Slider'
import { Button, Pill, RoundButton } from './ui'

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

// Iso aika, "Ravintolaan 550 m, perillä 17.05" ja reitti Google Mapsiin (käyttäjä 28.12.2026).
function LegHead({ to, leg, onRoute }) {
  return (
    <BigHead
      value={leg.arrived ? 'Perillä' : `${leg.minutes} min`}
      text={leg.arrived ? `Matka ${to} on ajettu` : [[capital(to), leg.distance].filter(Boolean).join(' '), `perillä ${leg.at}`].join(', ')}
    >
      <RoundButton Icon={GoogleMapsIcon} iconSize={27} label="Avaa reitti Google Mapsissa" onPress={onRoute} />
    </BigHead>
  )
}

const capital = (text) => text[0].toUpperCase() + text.slice(1)

function ToRestaurant({ stop, leg, now, card, extra, added, arrive, onRoute }) {
  const { restaurant, bidCents, items, readyAt } = stop.gig
  return (
    <Panel
      appear
      swipe
      card={card}
      lowerFor={(extra ?? added)?.id}
      peek={<PeekRow title="Hae ruoka" text={restaurant.name} {...legPeek(leg)} />}
    >
      <LegHead to="ravintolaan" leg={leg} onRoute={onRoute} />
      <Place
        title={restaurant.name}
        text={[restaurant.address, countText(items)].filter(Boolean).join(', ')}
        facts={[
          ['Ruoka valmis', readyAt > now ? clock(readyAt) : 'Nyt'],
          ['Sovittu hinta', formatEuro(bidCents)],
        ]}
      />
      <Button title="Olen ravintolassa" onPress={arrive} />
    </Panel>
  )
}

// Tilausnumero isolla, ei noutokoodia (käyttäjä 28.12.2026).
function AtRestaurant({ stop, now, card, pickUp }) {
  const { restaurant, orderNumber, items, readyAt } = stop.gig
  // Näin kauan ruoan valmistumiseen.
  const waitMin = Math.max(0, Math.ceil((readyAt - now) / 60_000))
  const ready = waitMin ? { value: `${waitMin} min`, note: `valmis ${clock(readyAt)}` } : { value: 'Valmis' }
  return (
    <Panel appear swipe card={card} peek={<PeekRow title={`Tilaus ${orderNumber}`} text={restaurant.name} {...ready} />}>
      <BigHead huge value={orderNumber} text="Tilausnumero" />
      <Place title={restaurant.name} text={waitMin ? `Ruoka valmis ${waitMin} min päästä, ${clock(readyAt)}` : 'Ruoka on valmis'}>
        <ScrollView style={styles.items} accessibilityLabel={`Tuotteet, ${restaurant.name}`}>
          <Items items={items} />
        </ScrollView>
      </Place>
      <Slider title="Ruoka mukana" onChange={pickUp} />
    </Panel>
  )
}

function ToCustomer({ stop, leg, deliver, onRoute }) {
  const { dropoff } = stop.gig
  return (
    <Panel appear swipe peek={<PeekRow title="Vie asiakkaalle" text={dropoff.address} {...legPeek(leg)} />}>
      <LegHead to="asiakkaalle" leg={leg} onRoute={onRoute} />
      <Place title={dropoff.address} text={dropoff.notes}>
        <View style={styles.customer}>
          <Text style={styles.customerName} numberOfLines={1}>
            {dropoff.customer}
          </Text>
          <Pill title="Soita" label={`Soita: ${dropoff.customer}`} onPress={() => callPhone(dropoff.phone)} />
        </View>
      </Place>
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

// Sovitun keikan ajo: hae ruoka, tilausnumero, vie asiakkaalle, valmis.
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
  items: { flexGrow: 0, maxHeight: 122, marginTop: 14 },
  customer: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14 },
  customerName: { flex: 1, fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
  sum: { ...texts.sum, marginBottom: 18 },
})
