import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Bell, ChevronRight, CreditCard, Lock, MessageCircle, ReceiptText, User } from 'lucide-react-native'
import { Button } from '../../components/ui'
import ScrollTitleBar, { TITLE_BAR, useStuckOnScroll } from '../../components/ScrollTitleBar'
import { formatDisplayAddress } from '../../../../frontend/src/lib/format'
import { useAuth } from '../../lib/auth'
import { colors, fonts } from '../../theme'
import { useTabBarSpace } from '../../lib/tabBar'

const SUPPORT = 'mailto:tuki@bidrop.fi'

// Tilisivu sovelluksen näköisenä (käyttäjä 15.12.2026): iso otsikko,
// nimi + sähköposti ilman profiilikuvaa, täysleveät rivit ja paksut harmaat
// raidat ryhmien välissä. Ei kortteja, ympyröitä tai ikonilaattoja
// (käyttäjä hylkäsi ne "liian AI pohjana").
// Alasivut: app/asetukset/ (tiedot, salasana, ilmoitukset, maksutavat).
const GROUPS = [
  {
    title: 'Asetukset',
    rows: [
      { key: 'tiedot', label: 'Omat tiedot', hint: 'Nimi, puhelin ja osoite', Icon: User, to: '/asetukset/tiedot' },
      { key: 'salasana', label: 'Salasana', Icon: Lock, to: '/asetukset/salasana' },
      { key: 'ilmoitukset', label: 'Ilmoitukset', hint: 'Tilausten tila ja sähköpostit', Icon: Bell, to: '/asetukset/ilmoitukset' },
    ],
  },
  {
    title: 'Tilaaminen',
    rows: [
      { key: 'tilaukset', label: 'Tilaukset', hint: 'Käynnissä olevat ja aiemmat', Icon: ReceiptText, to: '/tilaukset' },
      { key: 'maksutavat', label: 'Maksutavat', hint: 'Kortit ja muut maksutavat', Icon: CreditCard, to: '/asetukset/maksutavat' },
    ],
  },
  {
    title: 'Apu',
    rows: [{ key: 'tuki', label: 'Ota yhteyttä', hint: 'tuki@bidrop.fi', Icon: MessageCircle, href: SUPPORT }],
  },
]

// Iso otsikko; nuoli ja vierittäessä esiin tuleva palkki: ScrollTitleBar
// (sama kuin "Näytä kaikki" -sivulla, käyttäjä 16.12.2026).
function Header() {
  const insets = useSafeAreaInsets()
  return (
    <Text style={[styles.title, { marginTop: insets.top + TITLE_BAR + 4 }]} accessibilityRole="header">
      Tili<Text style={styles.titleDot}>.</Text>
    </Text>
  )
}

function Row({ row, onPress, last }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
    >
      <row.Icon size={20} strokeWidth={1.7} color={colors.black} />
      <View style={[styles.rowBody, !last && styles.rowDivider]}>
        <View style={styles.rowText}>
          <Text style={styles.rowLabel}>{row.label}</Text>
          {row.hint ? (
            <Text style={styles.rowHint} numberOfLines={1}>
              {row.hint}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} strokeWidth={1.8} color="#b5b5b1" />
      </View>
    </Pressable>
  )
}

export default function AccountScreen() {
  const tabSpace = useTabBarSpace()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { session, customer, signOut } = useAuth()
  const back = () => (router.canGoBack() ? router.back() : router.navigate('/ravintolat'))
  const { stuck, onScroll } = useStuckOnScroll()

  if (!session) {
    return (
      <View style={styles.screen}>
        <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: tabSpace + 16 }}>
        <Header />
        <View style={styles.guest}>
          <Text style={styles.greeting}>
            Hei<Text style={styles.greetingDot}>.</Text>
          </Text>
          <Text style={styles.guestText}>
            Kirjaudu sisään, niin voit tilata, seurata tilauksiasi ja tallentaa osoitteesi.
          </Text>
          <View style={{ gap: 10, marginTop: 22 }}>
            <Button title="Kirjaudu sisään" onPress={() => router.push('/kirjautuminen')} />
            <Button title="Luo tili" variant="secondary" onPress={() => router.push('/rekisteroidy')} />
          </View>
        </View>
        </ScrollView>
        <ScrollTitleBar title="Tili" onBack={back} stuck={stuck} />
      </View>
    )
  }

  const name = customer?.name?.trim()
  const email = customer?.email || session.user.email
  const address = customer?.address ? formatDisplayAddress(customer.address) : null

  const open = (row) => {
    if (row.to) router.push(row.to)
    else if (row.href) Linking.openURL(row.href)
  }

  return (
    <View style={styles.screen}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: tabSpace + 16 }}>
        <Header />
        <View style={styles.profile}>
          <Text style={styles.greeting} numberOfLines={1}>
            {name ? `Hei, ${name.split(/\s+/)[0]}` : 'Hei'}
            <Text style={styles.greetingDot}>.</Text>
          </Text>
          {email ? (
            <Text style={styles.profileLine} numberOfLines={1}>
              {email}
            </Text>
          ) : null}
          {address ? (
            <Text style={styles.profileLine} numberOfLines={1}>
              {address}
            </Text>
          ) : null}
          <Pressable
            onPress={() => router.push('/asetukset/tiedot')}
            hitSlop={8}
            style={({ pressed }) => [styles.editWrap, pressed && { opacity: 0.5 }]}
            accessibilityRole="button"
          >
            <Text style={styles.edit}>Muokkaa tietoja</Text>
          </Pressable>
        </View>

        {GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            {group.rows.map((row, i) => (
              <Row key={row.key} row={row} last={i === group.rows.length - 1} onPress={() => open(row)} />
            ))}
          </View>
        ))}

        <Pressable
          onPress={async () => {
            await signOut()
            router.replace('/')
          }}
          style={({ pressed }) => [styles.signOut, pressed && styles.rowPressed]}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Kirjaudu ulos</Text>
        </Pressable>
      </ScrollView>
      <ScrollTitleBar title="Tili" onBack={back} stuck={stuck} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  title: {
    paddingHorizontal: 18,
    fontFamily: fonts.headingBold,
    fontSize: 30,
    lineHeight: 37,
    letterSpacing: -0.6,
    color: colors.black,
  },
  titleDot: { color: colors.orange, fontFamily: fonts.heading, fontSize: 40 },
  profile: { paddingHorizontal: 18, paddingTop: 26, paddingBottom: 26, gap: 2 },
  greeting: { marginBottom: 6, fontFamily: fonts.headingBold, fontSize: 24, lineHeight: 29, letterSpacing: -0.4, color: colors.black },
  greetingDot: { color: colors.orange, fontFamily: fonts.heading, fontSize: 29 },
  profileLine: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  editWrap: { alignSelf: 'flex-start', marginTop: 10 },
  edit: { fontFamily: fonts.medium, fontSize: 14, color: colors.black, textDecorationLine: 'underline' },
  groupTitle: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 2,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.textMuted,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18 },
  rowPressed: { backgroundColor: '#f7f7f5' },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 58,
    marginLeft: 16,
    paddingVertical: 11,
    paddingRight: 16,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#e6e6e3' },
  // Selkeä täysleveä viiva ryhmien välissä (käyttäjä 15.12.2026).
  group: { borderTopWidth: 1, borderTopColor: '#e1e1de' },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  rowLabel: { fontFamily: fonts.medium, fontSize: 15.7, color: colors.black },
  rowHint: { fontFamily: fonts.regular, fontSize: 13.1, color: colors.textMuted },
  signOut: { paddingHorizontal: 18, paddingVertical: 18, borderTopWidth: 1, borderTopColor: '#e1e1de' },
  signOutText: { fontFamily: fonts.medium, fontSize: 15.7, color: colors.orange },
  guest: { paddingHorizontal: 18, paddingTop: 26 },
  guestText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted },
})
