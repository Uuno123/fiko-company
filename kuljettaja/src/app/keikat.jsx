import { memo, useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import { BACK_BAR, BELOW, BELOW_SHIFT, SCROLLED_BAR } from '../components/Back'
import DayStrip from '../components/DayStrip'
import { Gigs } from '../components/GigsPage'
import Page from '../components/Page'
import { BodyText, TextButton } from '../components/ui'
import { dayName } from '../lib/dates'
import { daysOf, useEarnings } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { clock } from '../lib/now'
import { useSession } from '../lib/session'
import { colors, fonts } from '../theme'

// Näin monta päivää kerralla.
const DAYS = 10
// Vieritys, jolla päivä on heti yläreunan rivin alla ja sen viiva rivin takana.
const TO_TOP = BACK_BAR + BELOW - SCROLLED_BAR + 1
// Päivä vaihtuu päivärivillä jo vähän ennen kuin se on ylhäällä.
const EARLY = 80
// Hypyn ajan päivärivi ei seuraa ohi vilahtavia päiviä.
const JUMP_MS = 700

// Keikat (käyttäjän valinta demoista 27.12.2026): mistä minne isolla tekstillä,
// vain ohuita viivoja. Napautus avaa keikan sivun. Otsikon alla
// on päivärivi: päivä vie listassa sen päivän kohdalle.
export default function Keikat() {
  const { courier } = useSession()
  const earnings = useEarnings(courier.id)
  const days = useMemo(() => daysOf(earnings.gigs ?? []), [earnings.gigs])
  const [count, setCount] = useState(DAYS)
  const [active, setActive] = useState(0)
  const page = useRef(null)
  const tops = useRef([])
  // to: päivä, jonka paikkaa odotetaan. timer: hyppy on kesken.
  const jump = useRef({ to: null, timer: null })

  const positionOf = (index) => (index ? tops.current[index] + TO_TOP : 0)
  function scrollToDay(index) {
    clearTimeout(jump.current.timer)
    jump.current = { to: null, timer: setTimeout(() => (jump.current.timer = null), JUMP_MS) }
    page.current?.scrollTo({ y: positionOf(index), animated: true })
  }
  function select(index) {
    setActive(index)
    if (index < count) {
      scrollToDay(index)
      return
    }
    // Päivä ei ole vielä listassa: hyppy, kun sen paikka tiedetään.
    jump.current.to = index
    setCount(index + DAYS)
  }
  function follow(y) {
    if (jump.current.to != null || jump.current.timer) return
    let index = 0
    while (index + 1 < Math.min(count, days.length) && positionOf(index + 1) - EARLY <= y) index += 1
    setActive(index)
  }
  function placed(index, y) {
    tops.current[index] = y
    if (jump.current.to === index) scrollToDay(index)
  }

  return (
    <Page
      title="Keikat"
      scrollRef={page}
      onScrollTo={follow}
      below={days.length > 1 && <DayStrip days={days} active={active} onSelect={select} endSpace={BELOW_SHIFT} />}
    >
      <Gigs {...earnings}>
        {() =>
          days.length ? (
            <View>
              {days.slice(0, count).map((item, index) => (
                <View key={item.day.getTime()} onLayout={({ nativeEvent }) => placed(index, nativeEvent.layout.y)} style={index > 0 && styles.next}>
                  <Day {...item} />
                </View>
              ))}
              {days.length > count && <TextButton title="Näytä lisää" onPress={() => setCount(count + DAYS)} />}
            </View>
          ) : (
            <BodyText>Tehdyt keikkasi näkyvät tässä.</BodyText>
          )
        }
      </Gigs>
    </Page>
  )
}

// memo: vieritys vaihtaa päivärivin valintaa, lista ei muutu.
const Day = memo(function Day({ day, gigs, cents }) {
  const router = useRouter()
  return (
    <>
      <Text style={styles.heading} accessibilityRole="header">
        {dayName(day)}
      </Text>
      <Text style={styles.small}>
        {gigs.length === 1 ? '1 keikka,' : `${gigs.length} keikkaa, yhteensä`} {formatEuro(cents)}
      </Text>
      {gigs.map((gig, i) => (
        <Gig key={gig.id} gig={gig} last={i === gigs.length - 1} onPress={() => router.push(`/keikka/${gig.id}`)} />
      ))}
    </>
  )
})

function Gig({ gig, last, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.gig, !last && styles.divider, pressed && styles.pressed]}
    >
      <Text style={styles.place} numberOfLines={1}>
        {gig.restaurant}
      </Text>
      {gig.street !== '' && (
        <View style={styles.to}>
          <ArrowRight size={18} strokeWidth={2} color={colors.black} />
          <Text style={[styles.place, styles.fill]} numberOfLines={1}>
            {gig.street}
          </Text>
        </View>
      )}
      <Text style={[styles.small, styles.price]}>
        {clock(gig.deliveredAt)}, {formatEuro(gig.cents)}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  next: { marginTop: 8, paddingTop: 28, borderTopWidth: 1, borderColor: colors.line },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.4, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  gig: { paddingVertical: 18 },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  place: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 27, letterSpacing: -0.4, color: colors.black },
  to: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { marginTop: 5 },
  pressed: { opacity: 0.6 },
})
