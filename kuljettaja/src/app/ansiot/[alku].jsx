import { StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import GigsPage from '../../components/GigsPage'
import PlainRow from '../../components/PlainRow'
import SumHead from '../../components/SumHead'
import { BodyText } from '../../components/ui'
import { dateRange, longDate, onDate, startOfDay } from '../../lib/dates'
import { daysOf, paymentsFrom } from '../../lib/earnings'
import { formatEuro } from '../../lib/home'
import { texts } from '../../theme'

// Yksi maksu lähes kuten Woltin "Gross earnings" (käyttäjän kuva 28.12.2026):
// iso summa, yhteenveto ja päivät. Rivit avaavat toimitukset. alku:
// maksujakson ensimmäinen päivä millisekunteina.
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
function noteOf({ status, end, payDay }) {
  const day = onDate(payDay)
  if (status === 'paid') return `Maksettu tilille ${day}`
  if (status === 'waiting') return `Maksupäivä oli ${day} Maksua ei ole vielä merkitty maksetuksi.`
  if (end >= startOfDay(new Date())) return `Maksetaan tilille ${day} Summa kasvaa vielä uusista keikoista.`
  return `Maksetaan tilille ${day}`
}

function Payment({ payment }) {
  const router = useRouter()
  const { start, end, gigs, cents } = payment
  const open = (paiva) => router.push({ pathname: '/ansiot/[alku]/toimitukset', params: { alku: String(start.getTime()), ...(paiva && { paiva }) } })
  return (
    <View>
      <SumHead label={`Jakso ${dateRange(start, end)}`} cents={cents} note={noteOf(payment)} />
      {gigs.length > 0 && (
        <>
          <Text style={styles.heading} accessibilityRole="header">
            Yhteenveto
          </Text>
          <PlainRow title="Toimitukset" value={formatEuro(cents)} onPress={() => open()} />
          <Text style={styles.heading} accessibilityRole="header">
            Päivät
          </Text>
          {daysOf(gigs).map((item) => (
            <PlainRow key={item.day.getTime()} title={longDate(item.day)} value={formatEuro(item.cents)} onPress={() => open(String(item.day.getTime()))} />
          ))}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  heading: { ...texts.heading, marginTop: 28 },
})
