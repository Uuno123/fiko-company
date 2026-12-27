import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react-native'
import GigsPage from '../components/GigsPage'
import { dateRange, dayName, longDate } from '../lib/dates'
import { comingPayments, daysOf, paymentsFrom } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { colors, fonts } from '../theme'

// Ansiot (käyttäjän valinta 10 demosta 27.12.2026): pelkät maksut. Milloin
// rahaa tulee tilille ja kuinka paljon; napautus avaa maksun päivät. Ei kuvia
// rivien alussa (käyttäjä).
export default function Ansiot() {
  return <GigsPage title="Ansiot">{(gigs) => <Payments payments={paymentsFrom(gigs)} />}</GigsPage>
}

// Ensimmäisenä maksu, joka tulee tilille seuraavaksi.
function sectionsOf(payments) {
  const [next, ...later] = comingPayments(payments)
  return [
    ['Seuraava maksu', next ? [next] : []],
    ['Sen jälkeen', later],
    ['Odottaa maksua', payments.filter((payment) => payment.status === 'waiting')],
    ['Maksetut', payments.filter((payment) => payment.status === 'paid')],
  ].filter(([, items]) => items.length)
}

function Payments({ payments }) {
  const router = useRouter()
  const [open, setOpen] = useState(null)
  return (
    <View>
      {sectionsOf(payments).map(([title, items], index) => (
        <View key={title} style={index > 0 && styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {title}
          </Text>
          {items.map((payment) => {
            const key = payment.start.getTime()
            return <Payment key={key} payment={payment} open={open === key} onPress={() => setOpen(open === key ? null : key)} />
          })}
        </View>
      ))}
      {payments.some((payment) => payment.gigs.length) && (
        <Pressable onPress={() => router.push('/keikat')} accessibilityRole="link" style={({ pressed }) => [styles.row, styles.link, pressed && styles.pressed]}>
          <Text style={[styles.strong, styles.rowText]}>Katso kaikki keikat</Text>
          <ChevronRight size={18} strokeWidth={2} color={colors.black} />
        </Pressable>
      )}
    </View>
  )
}

function Payment({ payment, open, onPress }) {
  const count = payment.gigs.length
  const Chevron = open ? ChevronUp : ChevronDown
  return (
    <>
      <Pressable
        onPress={onPress}
        disabled={!count}
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled: !count }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.rowText}>
          <Text style={styles.strong}>{longDate(payment.payDay)}</Text>
          <Text style={styles.small}>
            {count === 1 ? '1 keikka' : count ? `${count} keikkaa` : 'Ei vielä keikkoja'}, {dateRange(payment.start, payment.end)}
          </Text>
        </View>
        <Text style={styles.strong}>{formatEuro(payment.cents)}</Text>
        {count > 0 && <Chevron size={18} strokeWidth={2} color={colors.black} />}
      </Pressable>
      {open && (
        <View style={styles.days}>
          {daysOf(payment.gigs).map(({ day, cents }) => (
            <View key={day.getTime()} style={styles.day}>
              <Text style={styles.dayText}>{dayName(day)}</Text>
              <Text style={styles.dayText}>{formatEuro(cents)}</Text>
            </View>
          ))}
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.4, color: colors.black },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 72, borderBottomWidth: 1, borderColor: colors.line },
  link: { minHeight: 64 },
  rowText: { flex: 1, gap: 3 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
  days: { paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line },
  day: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  dayText: { fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  pressed: { opacity: 0.6 },
})
