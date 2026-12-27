import { StyleSheet, View } from 'react-native'
import Page from '../components/Page'
import Rating from '../components/Rating'
import Review from '../components/Review'
import { BodyText, Button } from '../components/ui'
import { useReviews } from '../lib/reviews'
import { useSession } from '../lib/session'

// Asiakkaiden arvostelut kuljettajasta, uusin ensin (käyttäjän valinta
// 27.12.2026, malli 7): keskiarvo otsikon rivillä, nimi ja hyvin pienet tähdet
// ennen kommenttia. Kaikki eivät kirjoita mitään.
export default function Reviews() {
  const { courier } = useSession()
  const { reviews, failed, reload } = useReviews(courier)
  return (
    <Page title="Arvostelut" right={<Rating courier={courier} />}>
      {reviews?.length > 0 && (
        <View style={styles.list}>
          {reviews.map(({ id, ...review }) => (
            <Review key={id} {...review} />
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

const styles = StyleSheet.create({
  list: { marginTop: 12 },
})
