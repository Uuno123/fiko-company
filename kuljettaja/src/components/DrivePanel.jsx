import { useEffect } from 'react'
import { Vibration } from 'react-native'
import { travelMinutes } from '../../../frontend/src/lib/deliveryTime'
import { splitAddress } from '../lib/address'
import { useScreenAwake } from '../lib/awake'
import { formatEuro } from '../lib/home'
import { openRoute } from '../lib/navigation'
import { about, clock } from '../lib/now'
import { useSession } from '../lib/session'
import { colors } from '../theme'
import Badge from './Badge'
import DoorPanel from './DoorPanel'
import ExtraCard from './ExtraCard'
import { BigHead, Place } from './GigParts'
import GoogleMapsIcon from './GoogleMapsIcon'
import Panel from './Panel'
import PeekRow from './PeekRow'
import PickupPanel from './PickupPanel'
import { formatDistance } from './Row'
import Slider from './Slider'
import { RoundButton } from './ui'

// Arvio heittää aina vähän, joten pienestä ei muistuteta.
const LATE_FROM_MIN = 3
const LATE_BUZZ_MS = 400
const lateText = (minutes) => `Myöhässä ${minutes} min`

// Aika ja matka seuraavaan pysähdykseen. Kartta mittaa jäljellä olevan matkan
// katuja pitkin (left), siihen asti käytetään arviota.
// lateMin: näin paljon luvattua myöhemmin kuljettaja on perillä, 0 = ajoissa.
function legLeft(stop, left, now, vehicle, promisedAt) {
  const measured = left?.id === stop.id
  if (measured && !left.meters) return { arrived: true }
  const km = measured ? left.meters / 1000 : stop.km
  const minutes = measured ? travelMinutes(km, vehicle, 1) : stop.arriveMin
  const at = now + minutes * 60_000
  const lateMin = Math.floor((at - promisedAt) / 60_000)
  return { minutes, distance: formatDistance(km), at: clock(at), lateMin: lateMin >= LATE_FROM_MIN ? lateMin : 0 }
}

const legPeek = ({ arrived, minutes, distance, at }) => (arrived ? { value: 'Perillä' } : { value: `${minutes} min`, note: [distance, at].filter(Boolean).join(', ') })

// Myöhässä oleva näkee sen myös, kun paneeli on pienenä.
const peekText = (leg, text) => (leg.lateMin ? lateText(leg.lateMin) : text)

const MapsButton = ({ onPress }) => <RoundButton Icon={GoogleMapsIcon} iconSize={27} label="Avaa reitti Google Mapsissa" onPress={onPress} />

// Muistutus myöhästymisestä (käyttäjä 28.12.2026): merkki ja yksi värinä.
function LateBadge({ leg }) {
  const late = leg.lateMin > 0
  useEffect(() => {
    if (late) Vibration.vibrate(LATE_BUZZ_MS)
  }, [late])
  return late ? <Badge icon="clock" title={lateText(leg.lateMin)} color={colors.red} /> : null
}

function ToRestaurant({ stop, leg, now, card, extra, added, arrive, onRoute }) {
  const { restaurant, bidCents, readyAt } = stop.gig
  return (
    <Panel
      appear
      swipe
      card={card}
      lowerFor={(extra ?? added)?.id}
      peek={<PeekRow title="Hae ruoka" text={peekText(leg, restaurant.name)} {...legPeek(leg)} />}
    >
      <LateBadge leg={leg} />
      {/* Iso aika, "Ravintolaan 550 m, perillä 17.05" ja reitti Google Mapsiin (käyttäjä 28.12.2026). */}
      <BigHead
        value={leg.arrived ? 'Perillä' : `${leg.minutes} min`}
        text={leg.arrived ? 'Matka ravintolaan on ajettu' : `${['Ravintolaan', leg.distance].filter(Boolean).join(' ')}, perillä ${leg.at}`}
      >
        <MapsButton onPress={onRoute} />
      </BigHead>
      <Place
        title={restaurant.name}
        text={restaurant.address}
        facts={[
          ['Ruoka valmis', readyAt > now ? about(readyAt) : 'Nyt'],
          ['Sovittu hinta', formatEuro(bidCents)],
        ]}
      />
      <Slider title="Olen ravintolassa" onChange={arrive} />
    </Panel>
  )
}

function ToCustomer({ stop, leg, deliver, onRoute }) {
  const { street } = splitAddress(stop.gig.dropoff.address)
  return (
    <DoorPanel
      stop={stop}
      peek={<PeekRow title="Vie asiakkaalle" text={peekText(leg, street)} {...legPeek(leg)} />}
      arrived={Boolean(leg.arrived)}
      legText={leg.arrived ? 'Olet perillä' : `Asiakkaalle ${leg.minutes} min, perillä ${leg.at}`}
      badge={<LateBadge leg={leg} />}
      deliver={deliver}
      mapsButton={<MapsButton onPress={onRoute} />}
    />
  )
}

// Sovitun keikan ajo: hae ruoka, tilausnumero, vie asiakkaalle. Jokainen
// vaihe kuitataan liu'uttamalla (käyttäjä 28.12.2026).
export default function DrivePanel(props) {
  const { courier } = useSession()
  // Näyttö ei sammu kesken ajon.
  useScreenAwake()
  const { stops, extra, added } = props
  const stop = stops[0]
  const key = `${stop.gig.id}-${stop.gig.status}`
  const offered = extra ?? added
  const card = offered && <ExtraCard key={`${offered.id}-${offered.status}`} {...props} gig={offered} added={offered === added} />
  const leg = legLeft(stop, props.left, props.now, courier.vehicle, props.promisedAt)
  const shared = { ...props, stop, leg, card, onRoute: () => openRoute(stop.point, courier.vehicle) }
  if (stop.kind === 'dropoff') return <ToCustomer key={key} {...shared} />
  return stop.gig.status === 'atRestaurant' ? <PickupPanel key={key} {...shared} /> : <ToRestaurant key={key} {...shared} />
}
