import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { Check } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Back, { BACK_BAR } from '../../components/Back'
import CourierMap from '../../components/CourierMap'
import Detail, { DETAIL_INSET } from '../../components/Detail'
import GigsPage from '../../components/GigsPage'
import { formatDistance } from '../../components/Row'
import SumHead from '../../components/SumHead'
import { BodyText } from '../../components/ui'
import { dayName, duration, longDate, onDate } from '../../lib/dates'
import { paymentsFrom, useEarnings } from '../../lib/earnings'
import { starsText } from '../../lib/reviews'
import { isBike } from '../../lib/navigation'
import { clock } from '../../lib/now'
import { useSession } from '../../lib/session'
import { colors, fonts, GUTTER, texts } from '../../theme'


// Yksi tehty keikka lähes kuten Woltin tilaussivu (käyttäjä 28.12.2026): ajettu
// reitti kartalla, hinta, tilauksen tiedot ikoneilla, tuotteet ja keikan kulku.
// Kaikki näkyy suoraan, mitään ei tarvitse avata. Ei tukinappia: keikka on jo valmis.
export default function GigDetails() {
  const { id } = useLocalSearchParams()
  const { courier } = useSession()
  const { gigs } = useEarnings(courier.id)
  const gig = gigs?.find((item) => item.id === id)
  if (!gig) return <GigsPage title="Keikka">{() => <BodyText>Keikkaa ei löytynyt.</BodyText>}</GigsPage>
  return <Details gig={gig} payment={paymentsFrom(gigs).find((item) => item.gigs.includes(gig))} vehicle={courier.vehicle} />
}

function payoutOf(gig, payment) {
  if (gig.paidAt) return `Maksettu tilille ${onDate(gig.paidAt)}`
  return payment?.status === 'coming' ? `Maksetaan tilille ${onDate(payment.payDay)}` : 'Odottaa maksua'
}

function Details({ gig, payment, vehicle }) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const { from, to } = gig.points ?? {}
  // Pyöristetty: muuten kaaren viereen jää ohut rako.
  const mapHeight = Math.round(height * 0.36)
  const { agreedAt, pickedUpAt, deliveredAt, items, review } = gig
  const steps = [
    [agreedAt, 'Keikka sovittu'],
    [pickedUpAt, `Nouto, ${gig.restaurant}`],
    [deliveredAt, gig.street ? `Toimitus, ${gig.street}` : 'Toimitus'],
  ].filter(([at]) => at)
  return (
    <View style={styles.screen}>
      {from && (
        <View style={{ height: mapHeight }}>
          {/* Matka alkaa ravintolasta, joten oma sijainti jää noutomerkin alle. */}
          <CourierMap
            position={from}
            online={false}
            restaurants={[]}
            bottom={CORNER}
            route={{ stops: [{ ...from, label: 'pickup' }, { ...to, label: 'dropoff' }], profile: isBike(vehicle) ? 'cycling' : 'driving' }}
          />
        </View>
      )}
      <View style={[styles.panel, from && styles.overMap]}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: from ? 0 : insets.top + BACK_BAR, paddingBottom: insets.bottom + 24 }]}>
          <SumHead label={longDate(deliveredAt)} cents={gig.cents} note={payoutOf(gig, payment)} />

          <Heading>Tilauksen tiedot</Heading>
          <Detail icon="shop" label="Nouto" text={gig.restaurant} value={gig.number && `#${gig.number}`} />
          {gig.street !== '' && <Detail icon="place" label="Toimitus" text={gig.street} value={formatDistance(gig.km)} />}
          {items.map((item, index) => (
            <View key={`${index} ${item.name}`} style={[styles.item, index > 0 && styles.itemLine]}>
              <Text style={styles.quantity}>{item.quantity} x</Text>
              <Text style={styles.itemName}>{item.name}</Text>
            </View>
          ))}

          <Heading value={agreedAt && duration(agreedAt, deliveredAt)}>Keikan kulku</Heading>
          <View style={styles.steps}>
            {steps.map(([at, text], index) => (
              <View key={text} style={styles.step}>
                <Text style={styles.time}>{clock(at)}</Text>
                <View style={styles.rail}>
                  {index > 0 && <View style={styles.railLine} />}
                  <View style={styles.dot}>
                    <Check size={11} strokeWidth={3.5} color={colors.white} />
                  </View>
                </View>
                <Text style={[styles.stepText, index === steps.length - 1 && styles.last]} numberOfLines={1}>
                  {text}
                </Text>
              </View>
            ))}
          </View>

          {review && (
            <>
              <Heading>Arvostelu</Heading>
              <Detail icon="star" label={`${review.name}, ${dayName(review.at).toLowerCase()}`} text={review.comment || starsText(review.stars)} value={`${review.stars} ★`} />
            </>
          )}
        </ScrollView>
      </View>
      <Back title="Keikka" fallback="/keikat" onMap={Boolean(from)} />
    </View>
  )
}

const CORNER = 26

const Heading = ({ value, children }) => (
  <View style={styles.headingRow}>
    <Text style={[texts.heading, styles.fill]} accessibilityRole="header">
      {children}
    </Text>
    {Boolean(value) && <Text style={styles.value}>{value}</Text>}
  </View>
)

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  fill: { flex: 1 },
  panel: { flex: 1, backgroundColor: colors.white },
  // Samat pyöristetyt kulmat kuin keikan paneelissa.
  overMap: { marginTop: -CORNER, paddingTop: 24, borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER },
  content: { paddingHorizontal: GUTTER },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 28 },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
  // Tuotteet alkavat muiden tietojen tekstin kohdalta: ikoni ja väli 16.
  item: { flexDirection: 'row', gap: 12, marginLeft: DETAIL_INSET, marginRight: -GUTTER, paddingVertical: 14, paddingRight: GUTTER },
  itemLine: { borderTopWidth: 1, borderColor: colors.line },
  quantity: { minWidth: 26, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  itemName: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  steps: { marginTop: 8 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 44 },
  time: { width: 44, fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  rail: { width: 18, height: '100%', alignItems: 'center', justifyContent: 'center' },
  // Lyhyt viiva merkkien välissä.
  railLine: { position: 'absolute', top: -9, width: 1, height: 18, backgroundColor: colors.starOff },
  dot: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.black },
  stepText: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  last: { fontFamily: fonts.bold },
})
