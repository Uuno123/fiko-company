import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ignoreNextClick, letDragPassMap } from '../lib/browserDrag'
import { daysBetween, shortDate } from '../lib/dates'
import { comingPayments, paymentsFrom, useEarnings } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { ratingText } from '../lib/reviews'
import { useSession } from '../lib/session'
import { colors, fonts, GUTTER } from '../theme'

const DRAG_START = 8
// Näin pitkä veto vasemmalle sulkee, tai nopea lyhyempi pyyhkäisy.
const CLOSE = 80
const FLICK = 24
const FLICK_MS = 250

function gigsText(gigs) {
  const count = gigs.filter((gig) => daysBetween(gig.deliveredAt, new Date()) === 0).length
  if (!count) return 'Ei vielä keikkoja tänään'
  return count === 1 ? '1 keikka tänään' : `${count} keikkaa tänään`
}

function earningsText(gigs) {
  const [next] = comingPayments(paymentsFrom(gigs))
  return next?.cents ? `${formatEuro(next.cents)} tilille ${shortDate(next.payDay)}` : 'Ei tulevia maksuja'
}

// Valikko liukuu vasemmalta kartan päälle (käyttäjän valinta demoista 27.12.2026:
// ei logoa eikä ruksia, ylhäällä pelkkä nimi). Sulkeutuu kartasta, pyyhkäisemällä vasemmalle,
// Androidin paluunapista ja sivua valittaessa.
export default function SideMenu({ onClose }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { courier, signOut } = useSession()
  const { gigs } = useEarnings(courier.id)
  const width = Math.min(340, useWindowDimensions().width * 0.84)
  const [open] = useState(() => new Animated.Value(0))
  const drag = useRef({ x: 0, y: 0, at: 0 })
  // Korkeudet: vieritetään vain, jos valikko ei mahdu näytölle.
  const [room, setRoom] = useState(0)
  const [needed, setNeeded] = useState(0)
  const fits = needed <= room + 1

  const show = (duration) => Animated.timing(open, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  useEffect(() => {
    show(260)
    // Vain kerran, kun valikko avataan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function close() {
    Animated.timing(open, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(onClose)
  }
  function go(path) {
    onClose()
    router.push(path)
  }

  const swipe = {
    onStartShouldSetResponderCapture: ({ nativeEvent }) => {
      drag.current = { x: nativeEvent.pageX, y: nativeEvent.pageY, at: nativeEvent.timestamp }
      letDragPassMap()
      return false
    },
    // Tyhjässä kohdassa ei ole mitään painettavaa: valikko ottaa vedon heti
    // itselleen, muuten puhelin antaisi sen vieritykselle eikä mitään tapahtuisi.
    onStartShouldSetResponder: () => fits,
    // true: puhelimen oma vieritys ei saa keskeyttää vetoa.
    onResponderGrant: () => true,
    onMoveShouldSetResponderCapture: ({ nativeEvent }) => {
      const left = drag.current.x - nativeEvent.pageX
      return left > DRAG_START && left > Math.abs(nativeEvent.pageY - drag.current.y)
    },
    onResponderTerminationRequest: () => false,
    onResponderMove: ({ nativeEvent }) => open.setValue(Math.min(1, Math.max(0, 1 + (nativeEvent.pageX - drag.current.x) / width))),
    onResponderRelease: ({ nativeEvent }) => {
      ignoreNextClick()
      const left = drag.current.x - nativeEvent.pageX
      if (left > CLOSE || (left > FLICK && nativeEvent.timestamp - drag.current.at < FLICK_MS)) close()
      else show(160)
    },
    onResponderTerminate: () => show(160),
  }

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={close}>
      <View style={styles.fill} {...swipe}>
        <Animated.View style={[styles.backdrop, { opacity: open }]}>
          <Pressable style={styles.fill} onPress={close} accessibilityRole="button" accessibilityLabel="Sulje valikko" />
        </Animated.View>
        <Animated.View style={[styles.panel, { width, transform: [{ translateX: open.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]}>
          <ScrollView
            scrollEnabled={!fits}
            onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
            onContentSizeChange={(_width, height) => setNeeded(height)}
            contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 12 }]}
          >
            <View style={styles.top}>
              <Text style={styles.courier} numberOfLines={1} accessibilityRole="header">
                {courier.name?.trim().split(' ')[0] || 'Hei'}
                <Text style={styles.dot}>.</Text>
              </Text>
            </View>
            <Item title="Keikat" text={gigs ? gigsText(gigs) : ' '} onPress={() => go('/keikat')} />
            <Item title="Ansiot" text={gigs ? earningsText(gigs) : ' '} onPress={() => go('/ansiot')} />
            <Item title="Arvostelut" text={ratingText(courier)} onPress={() => go('/arvostelut')} />
            <Item title="Profiili" text="Omat tiedot ja asetukset" onPress={() => go('/profiili')} last />
            {/* Uloskirjautuminen valikon alareunassa, erillään sivuista. */}
            <View style={styles.bottom}>
              <View style={styles.bottomLine} />
              <Item title="Kirjaudu ulos" onPress={signOut} last />
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

function Item({ title, text, onPress, last = false }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.item, !last && styles.divider, pressed && styles.pressed]}>
      <Text style={styles.name} numberOfLines={1}>
        {title}
      </Text>
      {text && (
        <Text style={styles.text} numberOfLines={1}>
          {text}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  // Selaimessa veto ei saa maalata tekstiä.
  fill: { flex: 1, userSelect: 'none' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20, 21, 15, 0.45)' },
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: colors.white },
  content: { flexGrow: 1 },
  bottom: { marginTop: 'auto' },
  bottomLine: { height: 1, marginHorizontal: GUTTER, backgroundColor: colors.line },
  top: { marginHorizontal: GUTTER, paddingBottom: 20, borderBottomWidth: 1, borderColor: colors.line },
  courier: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 48, letterSpacing: -1.6, color: colors.black },
  dot: { color: colors.red },
  item: { minHeight: 80, justifyContent: 'center', gap: 2, marginHorizontal: GUTTER },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  name: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 27, letterSpacing: -0.4, color: colors.black },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  pressed: { opacity: 0.6 },
})
