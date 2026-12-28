import { StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Deliveries from '../../../components/Deliveries'
import GigsPage from '../../../components/GigsPage'
import SumHead from '../../../components/SumHead'
import { BodyText } from '../../../components/ui'
import { dateRange, longDate } from '../../../lib/dates'
import { daysOf, paymentsFrom, sumCents } from '../../../lib/earnings'
import { texts } from '../../../theme'

// Maksun toimitukset päivittäin (Woltin "Deliveries", käyttäjä 28.12.2026).
// paiva: vain yhden päivän toimitukset (millisekunteina).
export default function Toimitukset() {
  const { alku, paiva } = useLocalSearchParams()
  return (
    <GigsPage title="Toimitukset">
      {(gigs) => {
        const payment = paymentsFrom(gigs).find((item) => item.start.getTime() === Number(alku))
        const days = daysOf(payment?.gigs ?? []).filter((item) => !paiva || item.day.getTime() === Number(paiva))
        if (!days.length) return <BodyText>Toimituksia ei löytynyt.</BodyText>
        return (
          <View>
            <SumHead label={paiva ? longDate(days[0].day) : `Jakso ${dateRange(payment.start, payment.end)}`} cents={sumCents(days)} />
            {days.map((item) => (
              <View key={item.day.getTime()} style={styles.day}>
                {!paiva && (
                  <Text style={texts.heading} accessibilityRole="header">
                    {longDate(item.day)}
                  </Text>
                )}
                <Deliveries gigs={item.gigs} />
              </View>
            ))}
          </View>
        )
      }}
    </GigsPage>
  )
}

const styles = StyleSheet.create({
  day: { marginTop: 28 },
})
