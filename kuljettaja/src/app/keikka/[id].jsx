import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Arch, { ARCH } from '../../components/Arch'
import Back, { BACK_BAR } from '../../components/Back'
import CourierMap from '../../components/CourierMap'
import GigsPage from '../../components/GigsPage'
import { formatDistance } from '../../components/Row'
import SolidIcon from '../../components/SolidIcon'
import { BodyText } from '../../components/ui'
import { longDate, shortDate } from '../../lib/dates'
import { paymentsFrom, useEarnings } from '../../lib/earnings'
import { formatEuro } from '../../lib/home'
import { isBike } from '../../lib/navigation'
import { clock } from '../../lib/now'
import { useSession } from '../../lib/session'
import { colors, fonts, GUTTER } from '../../theme'

const ignore = () => {}

// Yksi tehty keikka tarkasti (käyttäjä 27.12.2026): ajettu reitti kartalla,
// kaari ja sen alla keikan vaiheet ja maksu.
export default function GigDetails() {
  const { id } = useLocalSearchParams()
  const { courier } = useSession()
  const { gigs } = useEarnings(courier.id)
  const gig = gigs?.find((item) => item.id === id)
  if (!gig) return <GigsPage title="Keikka">{() => <BodyText>Keikkaa ei löytynyt.</BodyText>}</GigsPage>
  return <Details gig={gig} payment={paymentsFrom(gigs).find((item) => item.gigs.includes(gig))} vehicle={courier.vehicle} />
}

function payoutOf(gig, payment) {
  if (gig.paidAt) return ['Maksettu tilille', shortDate(gig.paidAt)]
  return payment?.status === 'coming' ? ['Tulossa tilille', shortDate(payment.payDay)] : ['Odottaa maksua', '']
}

function Details({ gig, payment, vehicle }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const { from, to } = gig.points ?? {}
  const minutes = gig.pickedUpAt && Math.max(1, Math.round((gig.deliveredAt - gig.pickedUpAt) / 60_000))
  const [payText, payDay] = payoutOf(gig, payment)
  return (
    <View style={styles.screen}>
      {from && (
        <View style={{ height: height * 0.42 }}>
          {/* Matka alkaa ravintolasta, joten oma sijainti jää noutomerkin alle. */}
          <CourierMap
            position={from}
            online={false}
            restaurants={[]}
            route={{ stops: [{ ...from, label: 'pickup' }, { ...to, label: 'dropoff' }], profile: isBike(vehicle) ? 'cycling' : 'driving' }}
            onLeft={ignore}
          />
        </View>
      )}
      <View style={styles.panel}>
        {from && <Arch />}
        <ScrollView contentContainerStyle={{ paddingTop: from ? 0 : insets.top + BACK_BAR, paddingBottom: insets.bottom + 24 }}>
          <View style={styles.block}>
            <Text style={styles.place} accessibilityRole="header">
              {gig.restaurant}
            </Text>
            <View style={styles.to}>
              <ArrowRight size={19} strokeWidth={2} color={colors.black} />
              <Text style={[styles.place, styles.fill]}>{gig.street}</Text>
            </View>
            <Text style={styles.small}>
              {longDate(gig.deliveredAt)}
              {gig.number !== '' && `, tilaus ${gig.number}`}
            </Text>
          </View>

          <View style={styles.block}>
            {gig.agreedAt && <Line icon="agreed" title="Keikka sovittu" value={clock(gig.agreedAt)} />}
            {gig.pickedUpAt && <Line icon="food" title="Ruoka haettu" text={gig.restaurantStreet} value={clock(gig.pickedUpAt)} />}
            <Line icon="home" title="Toimitettu perille" text={gig.street} value={clock(gig.deliveredAt)} />
            {gig.km != null && <Line icon="place" title="Matka asiakkaalle" text={minutes && `${minutes} min`} value={formatDistance(gig.km)} />}
            <Line icon="euro" title="Sovittu hinta" value={formatEuro(gig.cents)} />
            <Line icon="wallet" title={payText} value={payDay} last />
          </View>
        </ScrollView>
      </View>
      <Back title="Keikka" fallback="/keikat" onMap={Boolean(from)} />
    </View>
  )
}

function Line({ icon, title, text, value, last = false }) {
  return (
    <View style={[styles.line, !last && styles.divider]}>
      <SolidIcon name={icon} size={19} />
      <View style={styles.fill}>
        <Text style={styles.strong}>{title}</Text>
        {Boolean(text) && <Text style={styles.small}>{text}</Text>}
      </View>
      <Text style={styles.strong}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  panel: { flex: 1, paddingTop: ARCH / 4, backgroundColor: colors.white },
  block: { paddingHorizontal: GUTTER },
  place: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, letterSpacing: -0.6, color: colors.black },
  to: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingVertical: 10 },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  strong: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: colors.gray },
})
