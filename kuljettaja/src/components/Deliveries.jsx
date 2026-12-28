import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatEuro } from '../lib/home'
import { clock } from '../lib/now'
import { colors, fonts, GUTTER } from '../theme'

// Tehdyt keikat riveinä (Woltin "Deliveries", käyttäjä 28.12.2026): ravintola ja
// kellonaika, alla osoite ja hinta. Napautus avaa keikan sivun.
export default function Deliveries({ gigs }) {
  const router = useRouter()
  return gigs.map((gig) => (
    <Pressable key={gig.id} onPress={() => router.push(`/keikka/${gig.id}`)} accessibilityRole="button" style={({ pressed }) => [styles.delivery, pressed && styles.pressed]}>
      <View style={styles.line}>
        <Text style={styles.name} numberOfLines={1}>
          {gig.restaurant}
        </Text>
        <Text style={styles.time}>{clock(gig.deliveredAt)}</Text>
      </View>
      <View style={styles.line}>
        <Text style={[styles.small, styles.fill]} numberOfLines={1}>
          {gig.street || 'Sovittu hinta'}
        </Text>
        <Text style={styles.small}>{formatEuro(gig.cents)}</Text>
      </View>
    </Pressable>
  ))
}

const styles = StyleSheet.create({
  delivery: { gap: 6, marginHorizontal: -GUTTER, paddingVertical: 16, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  line: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fill: { flex: 1 },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  time: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.gray },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  pressed: { opacity: 0.6 },
})
