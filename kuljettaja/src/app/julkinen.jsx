import { StyleSheet, Text, View } from 'react-native'
import Page from '../components/Page'
import Photo from '../components/Photo'
import PlainRow from '../components/PlainRow'
import RatingHead from '../components/RatingHead'
import { shortDate } from '../lib/dates'
import { publicName, useDeliveries, vehicleName } from '../lib/profile'
import { ratingOf, useReviews } from '../lib/reviews'
import { useSession } from '../lib/session'
import { colors, fonts, texts } from '../theme'

// Asiakas näkee uusimmat kirjoitetut arvostelut (bid_courier_profile, 0063).
const REVIEWS = 10

// Julkinen profiili (käyttäjä 28.12.2026): samat tiedot, jotka asiakas näkee
// kuljettajan tarjouksesta. Arvostelijoiden nimiä asiakas ei näe.
export default function PublicProfile() {
  const { courier } = useSession()
  const { reviews, failed } = useReviews(courier)
  const deliveries = useDeliveries(courier)
  const written = reviews?.filter(({ comment }) => comment !== '').slice(0, REVIEWS)
  const facts = [vehicleName(courier), !ratingOf(courier) && 'uusi kuljettaja', deliveries > 0 && (deliveries === 1 ? '1 toimitus' : `${deliveries} toimitusta`)]
  return (
    <Page title="Julkinen profiili">
      <View>
        <View style={styles.top}>
          <Photo courier={courier} />
          <View style={styles.main}>
            <Text style={styles.name} numberOfLines={1}>
              {publicName(courier)}
            </Text>
            <Text style={styles.text}>{facts.filter(Boolean).join(', ')}</Text>
          </View>
        </View>
        <RatingHead courier={courier} />
        {written?.length > 0 && (
          <>
            <Text style={styles.heading} accessibilityRole="header">
              Asiakkaiden arvostelut
            </Text>
            {written.map(({ id, stars, comment, at }) => (
              <PlainRow key={id} title={`${stars} ★`} text={comment} lines={0} value={shortDate(at)} />
            ))}
          </>
        )}
        {written?.length === 0 && <Text style={styles.none}>Ei vielä kirjoitettuja arvosteluja.</Text>}
        {!written && failed && <Text style={styles.none}>Arvosteluja ei saatu haettua.</Text>}
      </View>
    </Page>
  )
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 8, paddingBottom: 12 },
  main: { flex: 1 },
  name: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  heading: { ...texts.heading, marginTop: 28 },
  none: { marginTop: 28, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
})
