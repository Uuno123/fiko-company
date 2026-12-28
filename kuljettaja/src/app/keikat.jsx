import { useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronDown } from 'lucide-react-native'
import Deliveries from '../components/Deliveries'
import { Gigs } from '../components/GigsPage'
import Page from '../components/Page'
import PlainRow from '../components/PlainRow'
import Sheet from '../components/Sheet'
import SumHead from '../components/SumHead'
import { BodyText, Button } from '../components/ui'
import { dayName, monthName, monthTitle } from '../lib/dates'
import { daysOf, monthsOf, sumCents, useEarnings, useFirstYear } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { useSession } from '../lib/session'
import { colors, fonts, texts } from '../theme'

// Suodattimessa vain viimeisimmät kuukaudet, vanhemmat löytyvät vuodesta.
const FILTER_MONTHS = 3

// Keikat lähes kuten Woltin toimituslista (käyttäjä 28.12.2026): kuukauden summa,
// päivät otsikoina ja keikat niiden alla. Ei pyyhkäisyä eikä päivien vaihtoriviä.
// Summan yläpuolella on valittu kuukausi, ja siitä saa muut kuukaudet ja vuodet
// (käyttäjä: suodatin pois yläkulmasta). Valinta on sivun osoitteessa (kuu,
// vuosi): se säilyy, kun keikalta palataan.
export default function Keikat() {
  const { courier } = useSession()
  const params = useLocalSearchParams()
  // null: ei vuosinäkymässä.
  const year = Number(params.vuosi) || null
  const earnings = useEarnings(courier.id, year && new Date(year, 0, 1))
  const firstYear = useFirstYear(courier.id)
  const days = useMemo(() => daysOf(earnings.gigs ?? []), [earnings.gigs])
  const months = useMemo(() => monthsOf(days), [days])
  const router = useRouter()
  // Uusin kuukausi, jolla on keikkoja, on 0.
  const month = Math.max(0, Math.min(Number(params.kuu) || 0, months.length - 1))
  const [filterOpen, setFilterOpen] = useState(false)
  const page = useRef(null)
  function show(next) {
    page.current?.scrollTo({ y: 0, animated: false })
    router.setParams(next)
  }
  // Uusin ensin. Tämä vuosi on aina mukana.
  const thisYear = new Date().getFullYear()
  const years = Array.from({ length: thisYear - Math.min(firstYear ?? thisYear, year ?? thisYear) + 1 }, (_, back) => thisYear - back)
  const options = [
    ...months.slice(0, FILTER_MONTHS).map((item, index) => ({ key: `kuu ${index}`, title: monthTitle(item.month), text: countText(item.count) })),
    ...years.map((item) => ({ key: `vuosi ${item}`, title: `Vuosi ${item}`, text: 'Kaikki kuukaudet' })),
  ]
  return (
    <Page
      title="Keikat"
      scrollRef={page}
    >
      <Gigs {...earnings}>
        {() => {
          if (!days.length) return <BodyText>Tehdyt keikkasi näkyvät tässä.</BodyText>
          const period = <Period title={year ? `Vuosi ${year}` : monthTitle(months[month].month)} onPress={() => setFilterOpen(true)} />
          if (year) return <Year year={year} months={months} {...earnings} period={period} onOpen={(kuu) => router.push({ pathname: '/keikat', params: { kuu: String(kuu) } })} />
          return <Month {...months[month]} period={period} />
        }}
      </Gigs>
      {filterOpen && (
        <Sheet
          title="Näytä keikat"
          options={options}
          selected={year ? `vuosi ${year}` : `kuu ${month}`}
          onSelect={(key) => {
            setFilterOpen(false)
            const [name, value] = key.split(' ')
            show({ kuu: undefined, vuosi: undefined, [name]: value })
          }}
          onClose={() => setFilterOpen(false)}
        />
      )}
    </Page>
  )
}

// Suodatin: valittu aika ja nuoli alas.
function Period({ title, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, vaihda`} style={({ pressed }) => [styles.period, pressed && styles.pressed]}>
      <Text style={styles.periodText}>{title}</Text>
      <ChevronDown size={18} strokeWidth={2.4} color={colors.black} />
    </Pressable>
  )
}

// Vuoden kuukaudet summineen. Kuukausi aukeaa omaksi sivukseen, joten
// takaisin-nuoli palaa vuoteen.
function Year({ year, period, months, from, failed, reload, onOpen }) {
  if (from > +new Date(year, 0, 1)) {
    // Aikaa voi vaihtaa myös silloin, kun vuotta ei saada haettua.
    if (!failed) return <ActivityIndicator color={colors.black} style={styles.loading} />
    return (
      <View style={styles.failed}>
        {period}
        <BodyText>Vuoden keikkoja ei saatu haettua. Tarkista netti ja yritä uudelleen.</BodyText>
        <Button title="Yritä uudelleen" onPress={reload} />
      </View>
    )
  }
  const own = months.filter((item) => item.month.getFullYear() === year)
  if (!own.length) return (
      <SumHead cents={0} note="Ei keikkoja">
        {period}
      </SumHead>
    )
  return (
    <View>
      <SumHead cents={sumCents(own)} note={countText(own.reduce((sum, item) => sum + item.count, 0))}>
        {period}
      </SumHead>
      <View style={styles.section}>
        {own.map((item) => (
          <PlainRow key={item.month.getTime()} title={monthName(item.month)} text={countText(item.count)} value={formatEuro(item.cents)} onPress={() => onOpen(months.indexOf(item))} />
        ))}
      </View>
    </View>
  )
}

const countText = (count) => (count === 1 ? '1 keikka' : `${count} keikkaa`)

function Month({ period, days, count, cents }) {
  return (
    <View>
      <SumHead cents={cents} note={countText(count)}>
        {period}
      </SumHead>
      {days.map(({ day, gigs }) => (
        <View key={day.getTime()} style={styles.section}>
          <Text style={texts.heading} accessibilityRole="header">
            {dayName(day)}
          </Text>
          <Deliveries gigs={gigs} />
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
  period: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, height: 42, marginBottom: 10, paddingLeft: 18, paddingRight: 13, borderRadius: 21, backgroundColor: colors.fill },
  periodText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.black },
  pressed: { opacity: 0.6 },
  loading: { marginTop: 48 },
  failed: { gap: 20, marginTop: 20 },
})
