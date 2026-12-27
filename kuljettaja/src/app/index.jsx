import { useMemo, useRef, useState } from 'react'
import { KeyboardAvoidingView, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronRight, LocateFixed, Menu, UserRound } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import CourierMap from '../components/CourierMap'
import GigPanel from '../components/GigPanel'
import OnlineSlider from '../components/OnlineSlider'
import Panel, { PanelContext } from '../components/Panel'
import SideMenu from '../components/SideMenu'
import { Button, RoundButton, Title } from '../components/ui'
import { useGig } from '../lib/gig'
import { formatEuro, useDemand, useRestaurants, useToday } from '../lib/home'
import { useLocation } from '../lib/location'
import { isBike } from '../lib/navigation'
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

// Pääsivu (käyttäjän valinta 27.12.2026): kartta, kaaren alla päivän tiedot ja
// alimpana liukusäädin. Ei kytkintä kartan päällä eikä alapalkkia: muut sivut
// ovat vasemman yläkulman valikossa ja profiili oikeassa yläkulmassa.
export default function Home() {
  const router = useRouter()
  const map = useRef(null)
  const insets = useSafeAreaInsets()
  const [menuOpen, setMenuOpen] = useState(false)
  const { courier, online, setOnline } = useSession()
  const location = useLocation()
  const today = useToday(courier.id)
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
        <CourierMap ref={map} position={offer.position} online={active} restaurants={restaurants} route={route} bottom={covered} onLeft={setLeft} />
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
            <Panel>
              <Title center>{noLocation ? 'Sijainti puuttuu' : active ? 'Etsitään keikkoja' : 'Olet offline'}</Title>
              <Text style={styles.text}>
                {noLocation
                  ? 'Keikat haetaan sijaintisi läheltä.'
                  : active
                    ? 'Ilmoitamme heti, kun lähellä on tilaus.'
                    : 'Mene online, niin saat keikkoja läheltäsi.'}
              </Text>

              <Pressable
                style={({ pressed }) => [styles.row, styles.divider, pressed && styles.pressed]}
                onPress={() => router.push('/ansiot')}
                accessibilityRole="button"
              >
                <Text style={styles.rowLabel}>Tänään</Text>
                <Text style={styles.rowValue}>{today ? formatEuro(today.cents) : '–'}</Text>
                <ChevronRight size={18} strokeWidth={2} color={colors.icon} />
              </Pressable>
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>Alueella nyt</Text>
                  {demand && <Text style={styles.rowDetail}>{demand.detail}</Text>}
                </View>
                <Text style={styles.rowValue}>{demand?.label ?? '–'}</Text>
              </View>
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
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  menu: { position: 'absolute', left: GUTTER },
  profile: { position: 'absolute', right: GUTTER },
  text: { marginTop: 8, marginBottom: 18, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, textAlign: 'center', color: colors.gray },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 68 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  rowDetail: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
  rowValue: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  action: { marginTop: 14 },
  pressed: { opacity: 0.6 },
})
