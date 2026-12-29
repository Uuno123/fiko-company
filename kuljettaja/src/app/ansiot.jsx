import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import GigsPage from '../components/GigsPage'
import PlainRow from '../components/PlainRow'
import SumHead from '../components/SumHead'
import { dateRange, longDate, onDate } from '../lib/dates'
import { comingPayments, isGrowing, paymentsFrom } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { texts } from '../theme'

// Ansiot: ylhäällä seuraava maksu ja sen päivä, koska sitä kuljettaja tulee katsomaan
// (29.12.2026, ennen kaikki maksamaton yhteensä). Alla maksut riveinä, maksetut
// vuosittain. Maksu avautuu omalle sivulleen.
export default function Ansiot() {
  return <GigsPage title="Ansiot">{(gigs) => <Payments payments={paymentsFrom(gigs)} />}</GigsPage>
}

// [[otsikko, maksut]]. Tulossa: seuraava maksu ensin, muuten uusin ensin.
function sectionsOf(payments) {
  const paid = payments.filter((payment) => payment.status === 'paid')
  const years = [...new Set(paid.map((payment) => payment.payDay.getFullYear()))]
  return [
    ['Odottaa maksua', payments.filter((payment) => payment.status === 'waiting')],
    ['Tulossa', comingPayments(payments).filter((payment) => payment.gigs.length)],
    ...years.map((year) => [`Maksettu ${year}`, paid.filter((payment) => payment.payDay.getFullYear() === year)]),
  ].filter(([, items]) => items.length)
}

// Maksetuista riittää päivä ja summa. Muista kerrotaan, mistä keikoista ne ovat.
function textOf(payment) {
  if (payment.status === 'paid') return undefined
  const range = `Keikat ${dateRange(payment.start, payment.end)}`
  return isGrowing(payment) ? `${range} Kertyy vielä.` : range
}

function Payments({ payments }) {
  const router = useRouter()
  const [next] = comingPayments(payments)
  return (
    <View>
      <SumHead label="Seuraava maksu" cents={next.cents} note={next.gigs.length ? `Maksetaan tilille ${onDate(next.payDay)}` : 'Keikat maksetaan tilille joka toinen perjantai'} />
      {sectionsOf(payments).map(([title, items]) => (
        <View key={title} style={styles.section}>
          <Text style={texts.heading} accessibilityRole="header">
            {title}
          </Text>
          {items.map((payment) => (
            <PlainRow
              key={payment.start.getTime()}
              title={longDate(payment.payDay)}
              text={textOf(payment)}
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
