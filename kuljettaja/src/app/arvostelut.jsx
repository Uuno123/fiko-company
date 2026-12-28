import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Page from '../components/Page'
import PlainRow from '../components/PlainRow'
import RatingHead from '../components/RatingHead'
import { BodyText, Button } from '../components/ui'
import { dayName, daysBetween } from '../lib/dates'
import { useReviews } from '../lib/reviews'
import { useSession } from '../lib/session'
import { texts } from '../theme'

// Asiakkaiden arvostelut kuljettajasta, uusin ensin (käyttäjän valinta
// 28.12.2026, malli 1): keskiarvo isona ja samat rivit kuin muilla sivuilla,
// viikoittain. Nimen alla kommentin alku, tai päivä, jos asiakas antoi pelkät
// tähdet. Napautus avaa arvostelun.
export default function Reviews() {
  const router = useRouter()
  const { courier } = useSession()
  const { reviews, failed, reload } = useReviews(courier)
  return (
    <Page title="Arvostelut">
      {reviews?.length > 0 && (
        <View>
          <RatingHead courier={courier} />
          {weeksOf(reviews).map(([title, items]) => (
            <View key={title} style={styles.section}>
              <Text style={texts.heading} accessibilityRole="header">
                {title}
              </Text>
              {items.map(({ id, name, stars, comment, at }) => (
                <PlainRow key={id} title={name || 'Asiakas'} text={comment || dayName(at)} lines={2} value={`${stars} ★`} onPress={() => router.push(`/arvostelut/${id}`)} />
              ))}
            </View>
          ))}
        </View>
      )}
      {reviews?.length === 0 && <BodyText>Asiakas voi arvostella sinut toimituksen jälkeen. Arvostelut näkyvät tässä.</BodyText>}
      {!reviews && failed && (
        <>
          <BodyText>Arvosteluja ei saatu haettua. Tarkista netti ja yritä uudelleen.</BodyText>
          <Button title="Yritä uudelleen" onPress={reload} />
        </>
      )}
    </Page>
  )
}

// [[otsikko, arvostelut]] uusin ensin. Viikko alkaa maanantaista.
function weeksOf(reviews) {
  const today = new Date()
  const monday = (today.getDay() + 6) % 7
  const isSince = ({ at }, days) => daysBetween(at, today) <= days
  return [
    ['Tällä viikolla', reviews.filter((review) => isSince(review, monday))],
    ['Viime viikolla', reviews.filter((review) => !isSince(review, monday) && isSince(review, monday + 7))],
    ['Aiemmin', reviews.filter((review) => !isSince(review, monday + 7))],
  ].filter(([, items]) => items.length)
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
})
