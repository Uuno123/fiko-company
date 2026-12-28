import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import GigsPage from '../components/GigsPage'
import PlainRow from '../components/PlainRow'
import SumHead from '../components/SumHead'
import { longDate } from '../lib/dates'
import { comingPayments, paymentsFrom, unpaidCents } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { texts } from '../theme'

// Ansiot Woltin Finances-sivun mallilla (käyttäjä 28.12.2026): ylhäällä iso summa
// rahasta, jota ei ole vielä maksettu, kuten maksun omalla sivulla. Sen alla pelkkä
// maksupäivä ja summa, maksetut vuosittain. Maksu avautuu omalle sivulleen.
export default function Ansiot() {
  return <GigsPage title="Ansiot">{(gigs) => <Payments payments={paymentsFrom(gigs)} />}</GigsPage>
}

// [[otsikko, maksut]]. Tulossa: seuraava maksu ensin, muuten uusin ensin.
function sectionsOf(payments) {
  const paid = payments.filter((payment) => payment.status === 'paid')
  const years = [...new Set(paid.map((payment) => payment.payDay.getFullYear()))]
  return [
    ['Tulossa', comingPayments(payments)],
    ['Odottaa maksua', payments.filter((payment) => payment.status === 'waiting')],
    ...years.map((year) => [`Maksettu ${year}`, paid.filter((payment) => payment.payDay.getFullYear() === year)]),
  ].filter(([, items]) => items.length)
}

function Payments({ payments }) {
  const router = useRouter()
  return (
    <View>
      <SumHead label="Maksamatta" cents={unpaidCents(payments)} note="Maksetaan tilille joka toinen perjantai" />
      {sectionsOf(payments).map(([title, items]) => (
        <View key={title} style={styles.section}>
          <Text style={texts.heading} accessibilityRole="header">
            {title}
          </Text>
          {items.map((payment) => (
            <PlainRow
              key={payment.start.getTime()}
              title={longDate(payment.payDay)}
              value={formatEuro(payment.cents)}
              onPress={() => router.push(`/ansiot/${payment.start.getTime()}`)}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
})
