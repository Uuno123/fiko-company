import { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native'
import { formatEuro } from '../lib/home'
import { colors, floating, fonts } from '../theme'
import { itemsText } from './Items'
import PeekRow from './PeekRow'
import { Button, Pill } from './ui'

// Kesken ajon tullut keikka, joka on samalla matkalla (käyttäjän pyyntö
// 27.12.2026). Pieni kortti kartan päällä: ajo jatkuu sen alla, ja tarjous
// lähtee yhdellä painalluksella. Yläosaa napauttamalla voi vaihtaa hinnan.
export default function ExtraCard({ gig, added, placeBid, withdraw, acceptCustomerPrice, changePrice, skip }) {
  const [enter] = useState(() => new Animated.Value(0))
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [enter])

  const { restaurant, dropoff, bidCents, customerCents, together } = gig
  const place = `${restaurant.name} → ${dropoff.area}`
  let content
  if (added) content = <PeekRow title="Lisätty matkaasi" text={restaurant.name} value={formatEuro(bidCents)} note="sovittu" />
  else if (gig.status === 'sent') {
    content = (
      <PeekRow title={`Tarjosit ${formatEuro(bidCents)}`} text={restaurant.name}>
        <Pill title="Peru" label="Peru tarjous" onPress={withdraw} />
      </PeekRow>
    )
  } else {
    const counter = gig.status === 'counter'
    content = (
      <>
        <Pressable onPress={changePrice} accessibilityRole="button" accessibilityHint="Vaihda hinta" style={({ pressed }) => pressed && styles.pressed}>
          {counter ? (
            <PeekRow title="Asiakas tarjoaa" text={place} lines={2} value={formatEuro(customerCents)} note={`sinä ${formatEuro(bidCents)}`} />
          ) : (
            <PeekRow title="Sopii matkaasi" text={`${place}\n${itemsText(gig.items)}`} lines={4} value={`+${together.extraMin} min`} note="lisäaikaa" />
          )}
        </Pressable>
        <View style={styles.actions}>
          <View style={styles.main}>
            {counter ? (
              <Button title={`Hyväksy ${formatEuro(customerCents)}`} onPress={acceptCustomerPrice} />
            ) : (
              <Button title={`Tarjoa ${formatEuro(bidCents)}`} onPress={() => placeBid(bidCents)} />
            )}
          </View>
          <Pressable onPress={skip} accessibilityRole="button" style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
            <Text style={styles.skipText}>Ohita</Text>
          </Pressable>
        </View>
      </>
    )
  }

  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] })
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[styles.card, { opacity: enter, transform: [{ translateY: rise }] }]}>
      {content}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 24, backgroundColor: colors.white, ...floating },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 14 },
  main: { flex: 1 },
  skip: { height: 56, justifyContent: 'center', paddingHorizontal: 20 },
  skipText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  pressed: { opacity: 0.6 },
})
