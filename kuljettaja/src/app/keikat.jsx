import { useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { ChevronDown } from 'lucide-react-native'
import DayFold from '../components/DayFold'
import Deliveries from '../components/Deliveries'
import { Gigs } from '../components/GigsPage'
import Page from '../components/Page'
import PeriodPill from '../components/PeriodPill'
import PlainRow from '../components/PlainRow'
import Sheet from '../components/Sheet'
import SumHead from '../components/SumHead'
import { BodyText, Button } from '../components/ui'
import { daysBetween, monthName, monthTitle } from '../lib/dates'
import { daysOf, monthsOf, sumCents, useEarnings, useFirstYear } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { useSession } from '../lib/session'
import { colors, texts } from '../theme'

// Suodattimessa vain viimeisimmät kuukaudet, vanhemmat löytyvät vuodesta.
const FILTER_MONTHS = 3

// Tänään isona ja auki, saman kuukauden aiemmat päivät kiinni sen alla (käyttäjän
// valinta demoista 29.12.2026). Kuukauden nimestä saa muut kuukaudet ja vuodet.
// Muu kuukausi on yksin sivulla: summa ylhäällä ja päivät kiinni. Valinta on sivun osoitteessa (kuu,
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
          if (!year && !month) return <Latest {...months[0]} onPick={() => setFilterOpen(true)} />
          const period = <PeriodPill title={year ? `Vuosi ${year}` : monthTitle(months[month].month)} onPress={() => setFilterOpen(true)} />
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

const isToday = ({ day }) => daysBetween(day, new Date()) === 0

// Viimeisin kuukausi, jolla on keikkoja, ja sen yläpuolella aina tämä päivä.
function Latest({ month, days, count, cents, onPick }) {
  const today = days.find(isToday)
  return (
    <View>
      <SumHead label="Tänään" cents={today?.cents ?? 0} note={today ? undefined : 'Ei vielä keikkoja'} />
      {today && (
        <View style={styles.today}>
          <Deliveries gigs={today.gigs} />
        </View>
      )}
      <View style={styles.monthRow}>
        <Pressable onPress={onPick} accessibilityRole="button" accessibilityLabel={`${monthTitle(month)}, vaihda`} hitSlop={8} style={({ pressed }) => [styles.month, pressed && styles.pressed]}>
          <Text style={texts.heading}>{monthTitle(month)}</Text>
          <ChevronDown size={18} strokeWidth={2.4} color={colors.black} />
        </Pressable>
        <Text style={texts.heading}>{formatEuro(cents)}</Text>
      </View>
      {/* Summassa on myös tämä päivä, vaikka se ei ole alla olevassa listassa. */}
      <Text style={[texts.small, styles.note]}>{today && days.length > 1 ? `${countText(count)}, tämä päivä mukana` : countText(count)}</Text>
      <Folds days={days.filter((item) => item !== today)} />
    </View>
  )
}

function Month({ period, days, count, cents }) {
  return (
    <View>
      <SumHead cents={cents} note={countText(count)}>
        {period}
      </SumHead>
      <View style={styles.folds}>
        <Folds days={days} />
      </View>
    </View>
  )
}

const Folds = ({ days }) => days.map((item) => <DayFold key={item.day.getTime()} {...item} />)

const styles = StyleSheet.create({
  section: { marginTop: 28 },
  today: { marginTop: 6 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 32 },
  month: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  note: { marginTop: 2, marginBottom: 6 },
  folds: { marginTop: 14 },
  pressed: { opacity: 0.6 },
  loading: { marginTop: 48 },
  failed: { gap: 20, marginTop: 20 },
})
