import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ignoreNextClick, letDragPassMap } from '../lib/browserDrag'
import { daysBetween } from '../lib/dates'
import { paymentsFrom, unpaidCents, useEarnings } from '../lib/earnings'
import { formatEuro } from '../lib/home'
import { ratingText, shortRating } from '../lib/reviews'
import { useSession } from '../lib/session'
import { colors, fonts, GUTTER } from '../theme'
import { ARCH, SideArch } from './Arch'
import PlainRow from './PlainRow'
import { Title } from './ui'

const DRAG_START = 8
// Näin pitkä veto vasemmalle sulkee, tai nopea lyhyempi pyyhkäisy.
const CLOSE = 80
const FLICK = 24
const FLICK_MS = 250

// Vain luku, jolla on merkitystä juuri nyt: tyhjästä ei kerrota mitään.
function gigsText(gigs) {
  const count = gigs.filter((gig) => daysBetween(gig.deliveredAt, new Date()) === 0).length
  return count ? `${count} tänään` : null
}

// Sama summa kuin Ansiot-sivun yläreunassa.
function earningsText(gigs) {
  const cents = unpaidCents(paymentsFrom(gigs))
  return cents ? formatEuro(cents) : null
}

// Valikko liukuu vasemmalta kartan päälle, ja sen reuna on Bidropin kaari
// (käyttäjä 29.12.2026). Rivin luku on suoraan nimen alla, ei omana sarakkeenaan.
// Ei logoa, ruksia eikä ikoneja. Sulkeutuu kartasta,
// pyyhkäisemällä vasemmalle, Androidin paluunapista ja sivua valittaessa.
export default function SideMenu({ onClose }) {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { courier, signOut } = useSession()
  const { gigs } = useEarnings(courier.id)
  // Koko leveys kaaren kanssa.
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
        <Animated.View style={[styles.panel, { width: width - ARCH, transform: [{ translateX: open.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]}>
          <SideArch />
          <ScrollView
            scrollEnabled={!fits}
            onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
            onContentSizeChange={(_width, height) => setNeeded(height)}
            contentContainerStyle={[styles.content, { paddingTop: insets.top + 22, paddingBottom: insets.bottom + 12 }]}
          >
            <View style={styles.name}>
              <Title lines={1}>{courier.name?.trim().split(' ')[0] || 'Hei'}</Title>
            </View>
            <PlainRow inset title="Keikat" text={gigs && gigsText(gigs)} onPress={() => go('/keikat')} />
            <PlainRow inset title="Ansiot" text={gigs && earningsText(gigs)} onPress={() => go('/ansiot')} />
            <PlainRow inset title="Arvostelut" text={shortRating(courier)} label={`Arvostelut, ${ratingText(courier)}`} onPress={() => go('/arvostelut')} />
            <PlainRow inset title="Tilastot" onPress={() => go('/tilastot')} />
            <PlainRow inset title="Profiili" onPress={() => go('/profiili')} />
            <PlainRow inset last title="Asiakastuki" onPress={() => go('/tuki')} />
            <Pressable onPress={signOut} accessibilityRole="button" style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
              <Text style={styles.signOutText}>Kirjaudu ulos</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  // Selaimessa veto ei saa maalata tekstiä.
  fill: { flex: 1, userSelect: 'none' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(20, 21, 15, 0.45)' },
  panel: { position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: colors.white },
  content: { flexGrow: 1, paddingLeft: GUTTER, paddingRight: 14 },
  name: { marginBottom: 6 },
  signOut: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 48, marginTop: 'auto' },
  signOutText: { fontFamily: fonts.medium, fontSize: 15, color: colors.gray },
  pressed: { opacity: 0.6 },
})
