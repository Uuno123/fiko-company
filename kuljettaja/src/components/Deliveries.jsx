import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { formatEuro } from '../lib/home'
import { clock } from '../lib/now'
import { colors, fonts, GUTTER, texts } from '../theme'

// Tehdyt keikat riveinä: ravintola, alla osoite ja kellonaika, oikealla hinta
// (käyttäjän valinta demoista 29.12.2026). Napautus avaa keikan sivun. plain: ei
// viivoja, kun keikat ovat avatun päivän alla.
export default function Deliveries({ gigs, plain = false }) {
  const router = useRouter()
  return gigs.map((gig) => (
    <Pressable key={gig.id} onPress={() => router.push(`/keikka/${gig.id}`)} accessibilityRole="button" style={({ pressed }) => [styles.delivery, plain && styles.plain, pressed && styles.pressed]}>
      <View style={styles.main}>
        <Text style={texts.row} numberOfLines={1}>
          {gig.restaurant}
        </Text>
        {/* Pitkä osoite lyhenee, kellonaika näkyy aina. */}
        <View style={styles.line}>
          {Boolean(gig.street) && (
            <Text style={[texts.small, styles.street]} numberOfLines={1}>
              {gig.street}
            </Text>
          )}
          <Text style={[texts.small, styles.time]} numberOfLines={1}>{`${gig.street ? ', ' : ''}${clock(gig.deliveredAt)}`}</Text>
        </View>
      </View>
      <Text style={styles.cents}>{formatEuro(gig.cents)}</Text>
    </Pressable>
  ))
}

const styles = StyleSheet.create({
  delivery: { flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: -GUTTER, paddingVertical: 15, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  plain: { paddingVertical: 11, borderBottomWidth: 0 },
  main: { flex: 1, gap: 3 },
  line: { flexDirection: 'row' },
  street: { flexShrink: 1 },
  time: { flexShrink: 0 },
  cents: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.black },
  pressed: { opacity: 0.6 },
})
