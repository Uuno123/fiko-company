import { useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Linking, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { LocateFixed, Menu, UserRound } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import CourierMap from '../components/CourierMap'
import DeliveredNote from '../components/DeliveredNote'
import GigPanel from '../components/GigPanel'
import HomeRow from '../components/HomeRow'
import MapWait from '../components/MapWait'
import OfflineSheet from '../components/OfflineSheet'
import OnlineSlider from '../components/OnlineSlider'
import Panel, { PanelContext } from '../components/Panel'
import ShiftPanel from '../components/ShiftPanel'
import SideMenu from '../components/SideMenu'
import { Button, Pill, RoundButton, Title } from '../components/ui'
import { daysBetween } from '../lib/dates'
import { useDrivenKm } from '../lib/driven'
import { sumCents, useEarnings } from '../lib/earnings'
import { useGig } from '../lib/gig'
import { formatEuro, useDemand, useRestaurants } from '../lib/home'
import { useLocation } from '../lib/location'
import { isBike } from '../lib/navigation'
import { clock } from '../lib/now'
import { useSession } from '../lib/session'
import { prepMinutes } from '../lib/trip'
import { hasCoords } from '../../../frontend/src/lib/deliveryTime'
import { colors, fonts, GUTTER, routeColors } from '../theme'

// Kartan yläkulman napit: 12 + 48. Tarjouksen reitti mahtuu niiden alle.
const MAP_BUTTONS = 60

// Kartan reitti. Listalla vain numeroidut noutopaikat, muuten koko matka.
// Ajon aikana reitti ja lukitus palloon pysyvät, vaikka toinen keikka on auki.
function routeFor({ stage, offers, gig, other, stops, demo }, vehicle) {
  const profile = isBike(vehicle) ? 'cycling' : 'driving'
  const colorOf = ({ number = 1 }) => routeColors[number - 1]
  const pin = ({ lat, lng }, label) => ({ lat, lng, label: String(label) })
  if (stage === 'list') return { stops: offers.map((item, index) => pin(item.restaurant, index + 1)) }
  if (stops.length) {
    return {
      stops: stops.map((stop) => pin(stop.point, stop.kind)),
      profile,
      driving: true,
      id: stops[0].id,
      demo: demo && stops[0].gig.status !== 'atRestaurant',
    }
  }
  // Kaksi keikkaa yhtä aikaa: valitun reitti omalla värillään, toinen haaleana sen alla.
  if (gig && other && [gig, other].every((item) => hasCoords(item.dropoff))) {
    const [main, pair] = [gig, other].map((item) => ({ id: item.id, color: colorOf(item), stops: [pin(item.restaurant, 'pickup'), pin(item.dropoff, 'dropoff')] }))
    return { ...main, pair, profile, offer: true }
  }
  if (gig?.together) return { stops: gig.together.stops.map((stop, index) => pin(stop.point, index + 1)), profile }
  if (gig) {
    // Yksin jäänyt keikka on aina musta, vaikka se olisi ollut sininen (käyttäjä 29.12.2026).
    const stops = [{ ...pin(gig.restaurant, 'pickup'), min: prepMinutes(gig) }]
    // Ennen hyväksyntää asiakkaasta kerrotaan vain alue, ei osoitetta.
    if (hasCoords(gig.dropoff)) stops.push({ ...pin(gig.dropoff, 'dropoff'), area: gig.dropoff.area })
    return { stops, profile, offer: true, id: gig.id, marked: Boolean(gig.number), color: colors.black }
  }
  return null
}

// Pääsivu (käyttäjän valinta 27.12.2026): kartta, kaari ja liukusäädin. Järjestys
// Woltin etusivulta (käyttäjän kuva 28.12.2026): otsikko ja alueen tilanne,
// liukusäädin ja rivit. Kartta on himmeä, kun ei olla
// ajossa. Rivit saa pois tieltä vetämällä paneelin pieneksi, ja se pysyy siinä
// koossa, johon kuljettaja sen jätti. Ei kytkintä kartan päällä eikä
// alapalkkia: muut sivut ovat valikossa ja profiilin napissa.
export default function Home() {
  const router = useRouter()
  const map = useRef(null)
  const insets = useSafeAreaInsets()
  const [menuOpen, setMenuOpen] = useState(false)
  const [choosingEnd, setChoosingEnd] = useState(false)
  const [small, setSmall] = useState(false)
  const { courier, online, setOnline, offlineAt, setOfflineAt, shift, deliveries, addDelivery, closeShift } = useSession()
  const location = useLocation()
  const { gigs } = useEarnings(courier.id)
  const demand = useDemand(location.position)
  const restaurants = useRestaurants()

  const noLocation = location.status === 'denied' || location.status === 'error'
  const active = online && !noLocation
  // Viimeisen toimituksen jälkeen ilmoitus etusivulla. Kahden keikan matkasta
  // näytetään molempien summa.
  const [note, setNote] = useState(null) // { id, text, cents }
  // Ajo alkaa: paneeli liukuu alas ja kartta saa tilaa. Ajo loppuu: rivit tulevat
  // takaisin (käyttäjä 28.12.2026). Kuljettaja voi silti itse vetää sen toiseen kokoon.
  const [wasActive, setWasActive] = useState(active)
  if (active !== wasActive) {
    setWasActive(active)
    setSmall(active)
    setNote(null)
  }

  const offer = useGig({ online: active, position: location.position, vehicle: courier.vehicle })
  // Keikalta palataan aina pieneen paneeliin, jos ajo jatkuu (käyttäjä 28.12.2026).
  const onGig = Boolean(offer.stage)
  const [wasOnGig, setWasOnGig] = useState(onGig)
  if (onGig !== wasOnGig) {
    setWasOnGig(onGig)
    if (onGig) setNote(null)
    else if (active) setSmall(true)
  }
  const driven = useDrivenKm()
  const onLeft = (message) => {
    driven.measure(message)
    setLeft(message)
  }
  const arrive = () => {
    driven.arrived(offer.stops[0])
    offer.arrive()
  }
  const deliver = () => {
    const { id, restaurant, bidCents } = offer.stops[0].gig
    addDelivery({ id, place: restaurant.name, cents: bidCents, km: driven.delivered(offer.stops[0]) })
    if (offer.stops.length === 1 && !shift?.endedAt) setNote({ id, text: offer.trip.length > 1 ? `${offer.trip.length} toimitusta` : restaurant.name, cents: offer.trip.reduce((sum, gig) => sum + gig.bidCents, 0) })
    offer.deliver()
  }
  const today = gigs && todayCents(gigs) + deliveries.filter((gig) => daysBetween(new Date(gig.at), new Date()) === 0).reduce((sum, gig) => sum + gig.cents, 0)
  // Kun sessio on päättynyt, sen yhteenveto näkyy kerran. Kesken jäänyt keikka ajetaan ensin loppuun.
  const summary = !onGig && shift?.endedAt && shift.gigs.length > 0
  // Kun tarjous on auki, Hylkää on profiilin paikalla (käyttäjä 30.12.2026). Se koskee vain
  // valittua keikkaa. Ajon aikana samassa paikassa on asiakastuki. Ravintolassa tuki on
  // paneelissa, joten kulma on tyhjä.
  const deciding = ['new', 'counter', 'fits'].includes(offer.stage)
  const bidding = deciding || offer.stage === 'sent'
  const atRestaurant = offer.stage === 'drive' && offer.stops[0].gig.status === 'atRestaurant'
  const route = routeFor(offer, courier.vehicle)
  const [covered, setCovered] = useState(0)
  const [left, setLeft] = useState(null)
  // Tarjousten reittien oikeat osuudet kartalta: { [id]: legs }.
  const [measured, setMeasured] = useState({})
  const located = Boolean(location.position)
  // Oikea kartta on piirtynyt ensimmäisen kerran.
  const [drawn, setDrawn] = useState(false)
  const onMap = (message) => {
    if (message.drawn) setDrawn(true)
    else if ('legs' in message) setMeasured((all) => ({ ...all, [message.id]: message.legs }))
    else onLeft(message)
  }
  const panel = useMemo(
    () => ({
      onCover: setCovered,
      onDrag: (height, end) => map.current?.cover(height, end),
      above: located && !bidding && <RoundButton onMap Icon={LocateFixed} label="Oma sijainti" onPress={() => map.current?.center()} />,
    }),
    [located, bidding, setCovered],
  )

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>
        <CourierMap ref={map} position={offer.position} online={active || Boolean(offer.stage)} dim={!active && !offer.stage} restaurants={restaurants} route={route} bottom={covered} top={insets.top + MAP_BUTTONS} onMessage={onMap} />
        <MapWait searching={!located} drawn={drawn} off={noLocation} bottom={covered} />
        <RoundButton onMap Icon={Menu} label="Valikko" style={[styles.menu, { top: insets.top + 12 }]} onPress={() => setMenuOpen(true)} />
        {deciding ? (
          <Pill onMap red title="Hylkää" label={`Hylkää ${offer.gig.restaurant.name}`} style={[styles.profile, { top: insets.top + 12 }]} onPress={offer.skip} />
        ) : atRestaurant ? null : offer.trip.length ? (
          <Pill onMap title="Asiakastuki" style={[styles.profile, { top: insets.top + 12 }]} onPress={() => router.push('/tuki')} />
        ) : (
          <RoundButton onMap Icon={UserRound} label="Profiili" style={[styles.profile, { top: insets.top + 12 }]} onPress={() => router.push('/profiili')} />
        )}
      </View>

      {note && !onGig && <DeliveredNote key={note.id} text={note.text} cents={note.cents} todayCents={today ?? note.cents} top={insets.top + 72} onHide={() => setNote(null)} />}

      <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.bottom}>
        <PanelContext.Provider value={panel}>
          {offer.stage ? (
            <GigPanel {...offer} arrive={arrive} deliver={deliver} left={left} legs={measured[offer.gig?.id]} otherLegs={measured[offer.other?.id]} />
          ) : summary ? (
            <ShiftPanel shift={shift} onClose={closeShift} />
          ) : (
            <Panel
              swipe
              small={small}
              onSmall={setSmall}
              more={
                <>
                  <HomeRow title="Tänään" value={gigs ? formatEuro(today) : '–'} onPress={() => router.push('/ansiot')} />
                  <HomeRow line title="Ajastettu lopetus" value={offlineAt ? `klo ${clock(offlineAt)}` : 'Ei asetettu'} muted={!offlineAt} onPress={() => setChoosingEnd(true)} />
                  <HomeRow line title="Asiakastuki" onPress={() => router.push('/tuki')} />
                </>
              }
            >
              <Title thin>{noLocation ? 'Sijainti puuttuu' : active ? 'Etsitään keikkoja' : 'Et ole ajossa'}</Title>
              <Text style={styles.text}>
                {noLocation
                  ? 'Keikat haetaan sijaintisi läheltä.'
                  : active
                    ? offlineAt
                      ? `Olet ajossa klo ${clock(offlineAt)} asti.`
                      : 'Ilmoitamme heti, kun lähellä on tilaus.'
                    : (demand ?? 'Aloita, niin saat keikkoja läheltäsi.')}
              </Text>
              <View style={styles.action}>
                {location.status === 'denied' ? (
                  <Button title="Avaa puhelimen asetukset" onPress={() => Linking.openSettings().catch(() => {})} />
                ) : location.status === 'error' ? (
                  <Button title="Yritä uudelleen" onPress={location.retry} />
                ) : (
                  <OnlineSlider online={active} onChange={setOnline} />
                )}
              </View>
            </Panel>
          )}
        </PanelContext.Provider>
      </KeyboardAvoidingView>

      {menuOpen && <SideMenu onClose={() => setMenuOpen(false)} />}
      {choosingEnd && (
        <OfflineSheet
          selected={offlineAt}
          onSelect={(time) => {
            setOfflineAt(time)
            // Ajan valinta aloittaa ajon (käyttäjä 28.12.2026).
            if (time && !noLocation) setOnline(true)
            setChoosingEnd(false)
          }}
          onClose={() => setChoosingEnd(false)}
        />
      )}
    </View>
  )
}

const todayCents = (gigs) => sumCents(gigs.filter((gig) => daysBetween(gig.deliveredAt, new Date()) === 0))

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  menu: { position: 'absolute', left: GUTTER },
  profile: { position: 'absolute', right: GUTTER },
  text: { marginTop: 4, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  action: { marginTop: 18, marginBottom: 10 },
})
