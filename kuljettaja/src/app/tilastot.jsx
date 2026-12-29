import { useMemo, useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import BarChart from '../components/BarChart'
import { Gigs } from '../components/GigsPage'
import Page from '../components/Page'
import PeriodPill from '../components/PeriodPill'
import PlainRow from '../components/PlainRow'
import { formatKm } from '../components/Row'
import Sheet from '../components/Sheet'
import SumHead from '../components/SumHead'
import { BodyText, Button } from '../components/ui'
import { useEarnings } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { useSession } from '../lib/session'
import { statPeriods, statsOf } from '../lib/stats'
import { colors, fonts, texts } from '../theme'

const countText = (count) => (count === 1 ? '1 keikka' : `${count} keikkaa`)

// Ei valikossa (käyttäjä 29.12.2026): palautetaan SideMenu-riville, kun kuljettajilla
// on keikkoja muutamalta kuukaudelta. Tilastot: sama alku kuin Keikoissa, sitten pylväät ja
// muutama luku. Pylvästä napauttamalla näkee sen päivän tai kuukauden. Valittu
// aika on sivun osoitteessa, kuten Keikoissa.
export default function Tilastot() {
  const { courier } = useSession()
  const router = useRouter()
  const params = useLocalSearchParams()
  const [periods] = useState(() => statPeriods())
  const period = periods.find((item) => item.key === params.aika) ?? periods[0]
  const earnings = useEarnings(courier.id, period.start)
  const [choosing, setChoosing] = useState(false)
  const pill = <PeriodPill title={period.title} onPress={() => setChoosing(true)} />
  return (
    <Page title="Tilastot">
      <Gigs {...earnings}>{(gigs) => <Stats key={period.key} gigs={gigs} period={period} pill={pill} {...earnings} />}</Gigs>
      {choosing && (
        <Sheet
          title="Näytä tilastot"
          options={periods.map(({ key, title }) => ({ key, title }))}
          selected={period.key}
          onSelect={(aika) => {
            setChoosing(false)
            router.setParams({ aika })
          }}
          onClose={() => setChoosing(false)}
        />
      )}
    </Page>
  )
}

function Stats({ gigs, period, pill, from, failed, reload }) {
  const stats = useMemo(() => statsOf(gigs, period), [gigs, period])
  // null: paras päivä tai kuukausi.
  const [picked, setPicked] = useState(null)
  if (from > +period.start) {
    if (!failed) return <ActivityIndicator color={colors.black} style={styles.loading} />
    return (
      <View style={styles.failed}>
        {pill}
        <BodyText>Tilastoja ei saatu haettua. Tarkista netti ja yritä uudelleen.</BodyText>
        <Button title="Yritä uudelleen" onPress={reload} />
      </View>
    )
  }
  if (!stats)
    return (
      <SumHead cents={0} note="Ei keikkoja">
        {pill}
      </SumHead>
    )

  const selected = picked ?? stats.best
  const bar = stats.bars[selected]
  const rows = [
    ['Keskihinta', formatEuro(stats.averageCents), 'Yhdestä keikasta'],
    ['Aika', stats.minutes != null && `${Math.round(stats.minutes)} min`, 'Hinnan sopimisesta ovelle, keskimäärin'],
    ['Matka', stats.km != null && formatKm(stats.km), 'Ravintoloista asiakkaille, yhteensä'],
    ['Vilkkain aika', stats.busiest, 'Silloin toimitit eniten'],
  ].filter(([, value]) => value)
  return (
    <View>
      <SumHead cents={stats.cents} note={countText(stats.count)}>
        {pill}
      </SumHead>
      <View style={styles.chart}>
        <View style={styles.picked} accessibilityLiveRegion="polite">
          <View style={styles.fill}>
            <Text style={styles.name} numberOfLines={1}>
              {capital(bar.name)}
            </Text>
            <Text style={texts.small}>{selected === stats.best ? `Paras ${period.unit}, ${countText(bar.count)}` : countText(bar.count)}</Text>
          </View>
          <Text style={styles.sum}>{formatEuro(bar.cents)}</Text>
        </View>
        <BarChart bars={stats.bars.map((item) => ({ ...item, description: `${capital(item.name)}, ${formatEuro(item.cents)}` }))} selected={selected} onSelect={setPicked} />
      </View>
      {rows.map(([title, value, text]) => (
        <PlainRow key={title} title={title} text={text} value={value} />
      ))}
    </View>
  )
}

const capital = (text) => text[0].toUpperCase() + text.slice(1)

const styles = StyleSheet.create({
  chart: { marginTop: 26, marginBottom: 14 },
  picked: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 },
  fill: { flex: 1 },
  name: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  sum: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.black },
  loading: { marginTop: 48 },
  failed: { gap: 20, marginTop: 20 },
})
