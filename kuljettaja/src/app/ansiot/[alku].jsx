import { StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import DayFold from '../../components/DayFold'
import GigsPage from '../../components/GigsPage'
import SumHead from '../../components/SumHead'
import { BodyText } from '../../components/ui'
import { dateRange, onDate } from '../../lib/dates'
import { daysOf, isGrowing, paymentsFrom } from '../../lib/earnings'
import { texts } from '../../theme'

// Yksi maksu: iso summa, milloin se maksetaan ja päivät, jotka aukeavat keikoiksi kuten
// Keikat-sivulla. alku: maksujakson ensimmäinen päivä millisekunteina.
export default function Maksu() {
  const { alku } = useLocalSearchParams()
  return (
    <GigsPage title="Maksu">
      {(gigs) => {
        const payment = paymentsFrom(gigs).find((item) => item.start.getTime() === Number(alku))
        return payment ? <Payment payment={payment} /> : <BodyText>Maksua ei löytynyt.</BodyText>
      }}
    </GigsPage>
  )
}

// Päivämäärä päättyy jo pisteeseen.
function noteOf(payment) {
  const { status, payDay } = payment
  const day = onDate(payDay)
  if (status === 'paid') return `Maksettu tilille ${day}`
  if (status === 'waiting') return `Maksupäivä oli ${day} Maksua ei ole vielä merkitty maksetuksi.`
  if (isGrowing(payment)) return `Maksetaan tilille ${day} Summa kasvaa vielä uusista keikoista.`
  return `Maksetaan tilille ${day}`
}

function Payment({ payment }) {
  const { start, end, gigs, cents } = payment
  return (
    <View>
      <SumHead label={`Keikat ${dateRange(start, end)}`} cents={cents} note={noteOf(payment)} />
      {gigs.length > 0 && (
        <View style={styles.days}>
          <Text style={texts.heading} accessibilityRole="header">
            Päivät
          </Text>
          {daysOf(gigs).map((item) => (
            <DayFold key={item.day.getTime()} {...item} />
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  days: { marginTop: 28 },
})
