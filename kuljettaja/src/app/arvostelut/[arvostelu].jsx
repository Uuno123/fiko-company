import { StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Deliveries from '../../components/Deliveries'
import Page from '../../components/Page'
import SumHead from '../../components/SumHead'
import { BodyText, Button } from '../../components/ui'
import { addDays, dayName } from '../../lib/dates'
import { useEarnings } from '../../lib/earnings'
import { useReviews } from '../../lib/reviews'
import { useSession } from '../../lib/session'
import { colors, fonts, texts } from '../../theme'

// Asiakas voi arvostella vielä myöhemmin, joten keikka haetaan näin paljon ennen arvostelua.
const GIG_DAYS_BEFORE = 31

// Yksi arvostelu (käyttäjä 28.12.2026): antaja, tähdet, koko kommentti ja
// keikka, jota se koskee.
export default function ReviewDetails() {
  const { arvostelu: id } = useLocalSearchParams()
  const { courier } = useSession()
  const { reviews, failed, reload } = useReviews(courier)
  const review = reviews?.find((item) => item.id === id)
  const { gigs } = useEarnings(courier.id, review && addDays(review.at, -GIG_DAYS_BEFORE))
  const gig = review && gigs?.find((item) => item.review?.id === id)
  return (
    <Page title="Arvostelu" fallback="/arvostelut">
      {review && (
        <View>
          <SumHead label={review.name || 'Asiakas'} value={`${review.stars} ★`} note={dayName(review.at)} />
          {review.comment !== '' && <Text style={styles.comment}>{review.comment}</Text>}
          {gig && (
            <>
              <Text style={styles.heading} accessibilityRole="header">
                Keikka
              </Text>
              <Deliveries gigs={[gig]} />
            </>
          )}
        </View>
      )}
      {reviews && !review && <BodyText>Arvostelua ei löytynyt.</BodyText>}
      {!reviews && failed && (
        <>
          <BodyText>Arvostelua ei saatu haettua. Tarkista netti ja yritä uudelleen.</BodyText>
          <Button title="Yritä uudelleen" onPress={reload} />
        </>
      )}
    </Page>
  )
}

const styles = StyleSheet.create({
  comment: { marginTop: 20, fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.black },
  heading: { ...texts.heading, marginTop: 28 },
})
