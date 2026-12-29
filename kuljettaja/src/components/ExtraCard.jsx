import { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { formatEuro } from '../lib/home'
import { colors, floating, fonts } from '../theme'
import { countText } from './Items'
import PeekRow from './PeekRow'
import Slider from './Slider'
import TimeLeft from './TimeLeft'
import { Pill } from './ui'

// Kortti nousee kartan päälle paneelin yläpuolelle.
export function Floating({ children }) {
  const [enter] = useState(() => new Animated.Value(0))
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [enter])
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] })
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.card, { opacity: enter, transform: [{ translateY: rise }] }]}>
      {children}
    </Animated.View>
  )
}

// Kesken ajon tullut keikka, joka on samalla matkalla (käyttäjän pyyntö
// 27.12.2026). Pieni kortti kartan päällä: ajo jatkuu sen alla, ja tarjous
// lähtee liu'uttamalla. Yläosaa napauttamalla voi vaihtaa hinnan.
export default function ExtraCard({ gig, added, placeBid, withdraw, acceptCustomerPrice, changePrice, skip }) {
  const { restaurant, dropoff, bidCents, customerCents, together } = gig
  const place = `${restaurant.name} → ${dropoff.area}`
  // Säädin on kortissa kapea, joten vastausaika on tekstissä.
  const left = <>aikaa <TimeLeft until={gig.expiresAt} /></>
  let content
  if (added) content = <PeekRow title="Lisätty matkaasi" text={restaurant.name} value={formatEuro(bidCents)} note="sovittu" />
  else if (gig.status === 'sent') {
    content = (
      <PeekRow title={`Tarjosit ${formatEuro(bidCents)}`} text={<>{restaurant.name}, <TimeLeft until={gig.expiresAt} /></>}>
        <Pill title="Peru" label="Peru tarjous" onPress={withdraw} />
      </PeekRow>
    )
  } else {
    const counter = gig.status === 'counter'
    content = (
      <>
        <Pressable onPress={changePrice} accessibilityRole="button" accessibilityHint="Vaihda hinta" style={({ pressed }) => pressed && styles.pressed}>
          {counter ? (
            <PeekRow title="Asiakas tarjoaa" text={<>{place}{'\n'}{left}</>} lines={3} value={formatEuro(customerCents)} note={`sinä ${formatEuro(bidCents)}`} />
          ) : (
            <PeekRow title="Sopii matkaasi" text={<>{place}{'\n'}{countText(gig.items)}, {left}</>} lines={3} value={`+${together.extraMin} min`} note="lisäaikaa" />
          )}
        </Pressable>
        <View style={styles.actions}>
          <View style={styles.main}>
            {counter ? (
              <Slider title={`Hyväksy ${formatEuro(customerCents)}`} onChange={() => acceptCustomerPrice()} />
            ) : (
              <Slider title={`Tarjoa ${formatEuro(bidCents)}`} onChange={() => placeBid(bidCents)} />
            )}
          </View>
          <Pressable onPress={skip} accessibilityRole="button" style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
            <Text style={styles.skipText}>Hylkää</Text>
          </Pressable>
        </View>
      </>
    )
  }

  return <Floating>{content}</Floating>
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 24, backgroundColor: colors.white, ...floating },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14 },
  main: { flex: 1 },
  skip: { height: 64, justifyContent: 'center', paddingHorizontal: 20 },
  skipText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.red },
  pressed: { opacity: 0.6 },
})
