import { useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Linking, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { LocateFixed, Menu, UserRound } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import CourierMap from '../components/CourierMap'
import GigPanel from '../components/GigPanel'
import IconRow from '../components/IconRow'
import OfflineSheet from '../components/OfflineSheet'
import OnlineSlider from '../components/OnlineSlider'
import Panel, { PanelContext } from '../components/Panel'
import SideMenu from '../components/SideMenu'
import { Button, RoundButton, Title } from '../components/ui'
import { daysBetween } from '../lib/dates'
import { sumCents, useEarnings } from '../lib/earnings'
import { useGig } from '../lib/gig'
import { formatEuro, useDemand, useRestaurants } from '../lib/home'
import { useLocation } from '../lib/location'
import { isBike } from '../lib/navigation'
import { clock } from '../lib/now'
import { useSession } from '../lib/session'
import { colors, fonts, GUTTER } from '../theme'

// Kartan reitti. Listalla vain numeroidut noutopaikat, muuten koko matka.
// Ajon aikana reitti ja lukitus palloon pysyvät, vaikka toinen keikka on auki.
function routeFor({ stage, offers, gig, stops, demo }, vehicle) {
  const profile = isBike(vehicle) ? 'cycling' : 'driving'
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
  if (gig?.together) return { stops: gig.together.stops.map((stop, index) => pin(stop.point, index + 1)), profile }
  if (gig) return { stops: [pin(gig.restaurant, 'pickup'), pin(gig.dropoff, 'dropoff')], profile }
  return null
}

// Pääsivu (käyttäjän valinta 27.12.2026): kartta, kaari ja liukusäädin. Järjestys
// Woltin etusivulta (käyttäjän kuva 28.12.2026): otsikko ja alueen tilanne,
// liukusäädin ja sen alla tiiviit rivit ikoneilla. Kartta on himmeä, kun ei olla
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
  const { courier, online, setOnline, offlineAt, setOfflineAt } = useSession()
  const location = useLocation()
  const { gigs } = useEarnings(courier.id)
  const demand = useDemand(location.position)
  const restaurants = useRestaurants()

  const noLocation = location.status === 'denied' || location.status === 'error'
  const active = online && !noLocation

  const offer = useGig({ online: active, position: location.position, restaurants, vehicle: courier.vehicle })
  const route = routeFor(offer, courier.vehicle)
  const [covered, setCovered] = useState(0)
  const [left, setLeft] = useState(null)
  const located = Boolean(location.position)
  const panel = useMemo(
    () => ({
      onCover: setCovered,
      above: located && <RoundButton onMap Icon={LocateFixed} label="Oma sijainti" onPress={() => map.current?.center()} />,
    }),
    [located],
  )

  return (
    <View style={styles.screen}>
      <View style={StyleSheet.absoluteFill}>
        <CourierMap ref={map} position={offer.position} online={active || Boolean(offer.stage)} dim={!active && !offer.stage} restaurants={restaurants} route={route} bottom={covered} onLeft={setLeft} />
        <RoundButton onMap Icon={Menu} label="Valikko" style={[styles.menu, { top: insets.top + 12 }]} onPress={() => setMenuOpen(true)} />
        <RoundButton
          onMap
          Icon={UserRound}
          label="Profiili"
          style={[styles.profile, { top: insets.top + 12 }]}
          onPress={() => router.push('/profiili')}
        />
      </View>

      <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.bottom}>
        <PanelContext.Provider value={panel}>
          {offer.stage ? (
            <GigPanel {...offer} left={left} />
          ) : (
            <Panel
              swipe
              small={small}
              onSmall={setSmall}
              more={
                <>
                  <IconRow icon="wallet" title="Tänään" value={gigs ? formatEuro(todayCents(gigs)) : '–'} onPress={() => router.push('/keikat')} />
                  <IconRow icon="clock" title="Ajastettu lopetus" value={offlineAt && clock(offlineAt)} onPress={() => setChoosingEnd(true)} />
                  <IconRow icon="chat" title="Asiakastuki" onPress={() => router.push('/tuki')} />
                </>
              }
            >
              <Title>{noLocation ? 'Sijainti puuttuu' : active ? 'Etsitään keikkoja' : 'Et ole ajossa'}</Title>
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
