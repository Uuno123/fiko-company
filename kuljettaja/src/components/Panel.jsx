import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native'
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ignoreNextClick, letDragPassMap } from '../lib/browserDrag'
import { colors, GUTTER } from '../theme'
import Arch, { ARCH } from './Arch'

const GAP = 16
const TOP = 10
const BOTTOM = 18
const PEEK = 56
// Androidin kolmen napin alapalkki on 48 korkea. Pieni rivi jää aina sen
// yläpuolelle, vaikka puhelin ilmoittaisi palkin korkeuden liian pienenä.
const SYSTEM_BAR = Platform.OS === 'android' ? 48 : 0

// above: nappi paneelin yläpuolella kartan päällä, liikkuu paneelin mukana.
// onCover(korkeus): näin paljon paneeli peittää kartan alareunasta.
// onDrag(korkeus, loppu): sama kesken vedon. loppu: paneeli palaa tähän kohtaan.
export const PanelContext = createContext({ above: null, onCover: () => {}, onDrag: () => {} })

// Veto alkaa vasta selvästä liikkeestä, jotta napit toimivat normaalisti.
const DRAG_START = 8
// Näin iso osa matkasta riittää, tai nopea pyyhkäisy (pikseliä millisekunnissa).
const COMMIT = 0.3
const FLICK = 0.2
// Jos sormi pysähtyy tätä pidemmäksi aikaa ennen nostoa, se ei ole pyyhkäisy.
const STILL_MS = 120
// Pienenä avautuva paneeli nousee ruudun alta, kun sen mitat ovat selvillä.
const OFF_SCREEN = 600

// Paljonko edellisestä paneelista oli piilossa: seuraava nousee sen verran.
let lastHidden = 0

function settle(shift, fold, hidden, collapsed) {
  const move = (value, toValue) => Animated.timing(value, { toValue, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true })
  Animated.parallel([move(shift, hidden), move(fold, collapsed ? 1 : 0)]).start()
}

// Valkoinen paneeli, joka liukuu koko ruudun kartan päällä. Liike on pelkkää
// siirtoa ja läpinäkyvyyttä: mikään ei vaihda kokoa kesken liikkeen, joten se
// pysyy sulavana hitaallakin puhelimella.
// appear: paneeli nousee alhaalta, esim. kun uusi keikka tulee.
// collapsed: paneeli laskeutuu alas niin, että vain peek-rivi näkyy.
// swipe: kuljettaja voi itse vetää paneelin matalaksi ja takaisin.
// card: kortti paneelin yläpuolella kartan päällä.
// more: rivit, jotka menevät ruudun alareunan alle, kun paneeli on pienenä.
// Muu sisältö jää silloin näkyviin, joten peek-riviä ei tarvita.
// small, onSmall: paneelin koko ja tieto kuljettajan valinnasta. Kun small vaihtuu,
// paneeli liukuu siihen kokoon.
// lowerFor: paneeli laskeutuu itse, kun tähän tulee uusi arvo.
export default function Panel(props) {
  // react-native-web hukkaa vedon, kun sormi siirtyy napilta toiselle, ellei
  // paneelin yläpuolella ole vielä yhtä kosketuksia kuuntelevaa näkymää.
  return (
    <View pointerEvents="box-none" onStartShouldSetResponder={() => false}>
      <SlidingPanel {...props} />
    </View>
  )
}

function SlidingPanel({ appear = false, collapsed: lowered = false, swipe = false, peek = null, card = null, more = null, small = false, onSmall, lowerFor = null, children }) {
  const { above, onCover, onDrag } = useContext(PanelContext)
  const insets = useSafeAreaInsets()
  const inset = Math.max(insets.bottom, initialWindowMetrics?.insets.bottom ?? 0)
  const [height, setHeight] = useState(0)
  const [shift] = useState(() => new Animated.Value(small ? OFF_SCREEN : appear ? Math.max(60, lastHidden) : 0))
  const [fold] = useState(() => new Animated.Value(lowered || small || lowerFor ? 1 : 0))
  const [folded, setFolded] = useState(Boolean(small || lowerFor))
  const [seen, setSeen] = useState(lowerFor)
  if (lowerFor !== seen) {
    setSeen(lowerFor)
    if (lowerFor) setFolded(true)
  }
  const [seenSmall, setSeenSmall] = useState(small)
  if (small !== seenSmall) {
    setSeenSmall(small)
    setFolded(small)
  }
  const [cardHeight, setCardHeight] = useState(0)
  const [moreHeight, setMoreHeight] = useState(0)
  const measured = height > 0 && (!more || moreHeight > 0)
  const cardSpace = card ? cardHeight : 0
  const collapsed = lowered || folded
  const range = more ? moreHeight : Math.max(0, height - (TOP + PEEK + BOTTOM + Math.max(inset, SYSTEM_BAR)))
  const hidden = collapsed ? range : 0
  const drag = useRef({ x: 0, y: 0, lastY: 0, lastAt: 0, speed: 0 })

  useEffect(() => {
    if (!measured) return
    lastHidden = hidden
    settle(shift, fold, hidden, collapsed)
  }, [measured, height, hidden, collapsed, shift, fold])

  useEffect(() => {
    if (measured) onCover(height - hidden + cardSpace)
  }, [measured, height, hidden, cardSpace, onCover])

  const goBack = () => {
    settle(shift, fold, hidden, collapsed)
    onDrag(height - hidden + cardSpace, true)
  }
  const toggle = (next) => {
    if (next) Keyboard.dismiss()
    setFolded(next)
    onSmall?.(next)
  }
  const dragging = {
    onStartShouldSetResponderCapture: ({ nativeEvent }) => {
      const { pageX, pageY, timestamp } = nativeEvent
      drag.current = { x: pageX, y: pageY, lastY: pageY, lastAt: timestamp, speed: 0 }
      letDragPassMap()
      return false
    },
    onMoveShouldSetResponderCapture: ({ nativeEvent }) => {
      const dy = Math.abs(nativeEvent.pageY - drag.current.y)
      return range > 0 && dy > DRAG_START && dy > Math.abs(nativeEvent.pageX - drag.current.x)
    },
    onResponderTerminationRequest: () => false,
    onResponderMove: ({ nativeEvent }) => {
      const now = drag.current
      const ms = nativeEvent.timestamp - now.lastAt
      if (ms > 0) {
        now.speed = (nativeEvent.pageY - now.lastY) / ms
        now.lastY = nativeEvent.pageY
        now.lastAt = nativeEvent.timestamp
      }
      const y = Math.min(range, Math.max(0, hidden + nativeEvent.pageY - drag.current.y))
      shift.setValue(y)
      fold.setValue(y / range)
      onDrag(height - y + cardSpace, false)
    },
    onResponderRelease: ({ nativeEvent }) => {
      ignoreNextClick()
      const way = collapsed ? -1 : 1
      const moved = (nativeEvent.pageY - drag.current.y) * way
      const speed = nativeEvent.timestamp - drag.current.lastAt < STILL_MS ? drag.current.speed * way : 0
      if (speed > FLICK || (moved > range * COMMIT && speed > -FLICK)) toggle(!collapsed)
      else goBack()
    },
    onResponderTerminate: goBack,
  }

  const fade = (from, to, outputRange) => fold.interpolate({ inputRange: [from, to], outputRange, extrapolate: 'clamp' })

  return (
    <Animated.View pointerEvents="box-none" style={[swipe && styles.swipe, { transform: [{ translateY: shift }] }]} {...(swipe ? dragging : null)}>
      <View pointerEvents="box-none" style={styles.above}>
        {above}
      </View>
      {card && (
        <View pointerEvents="box-none" onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)} style={styles.card}>
          {card}
        </View>
      )}
      <View pointerEvents="box-none" style={styles.lower}>
        <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)} style={[styles.panel, { paddingBottom: inset + BOTTOM }]}>
          <Arch />
          {more && children}
          <Animated.View
            aria-hidden={collapsed}
            pointerEvents={collapsed ? 'none' : 'auto'}
            onLayout={more ? (event) => setMoreHeight(event.nativeEvent.layout.height) : undefined}
            style={{ opacity: fade(0, 0.6, [1, 0]) }}
          >
            {more ?? children}
          </Animated.View>
          {peek && (
            <Animated.View aria-hidden={!collapsed} pointerEvents={collapsed ? 'auto' : 'none'} style={[styles.peek, { opacity: fade(0.5, 1, [0, 1]) }]}>
              {swipe ? (
                <Pressable onPress={() => toggle(false)} accessibilityRole="button">
                  {peek}
                </Pressable>
              ) : (
                peek
              )}
            </Animated.View>
          )}
        </View>
        {swipe && (
          <Pressable
            onPress={() => toggle(!collapsed)}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? 'Avaa tiedot' : 'Pienennä tiedot'}
            style={styles.handle}
          >
            <View style={styles.grip} />
          </Pressable>
        )}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Selaimessa veto ei saa maalata tekstiä.
  swipe: { userSelect: 'none' },
  handle: { position: 'absolute', top: GAP, alignSelf: 'center', width: 96, height: ARCH + TOP, alignItems: 'center', paddingTop: 11 },
  grip: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#d6d6d2' },
  above: { height: 48, alignItems: 'flex-end', paddingHorizontal: GUTTER },
  card: { paddingTop: 14, paddingHorizontal: 14 },
  lower: { paddingTop: ARCH + GAP },
  panel: { paddingHorizontal: GUTTER, paddingTop: TOP, backgroundColor: colors.white },
  peek: { position: 'absolute', top: TOP, left: GUTTER, right: GUTTER, height: PEEK, justifyContent: 'center' },
})
