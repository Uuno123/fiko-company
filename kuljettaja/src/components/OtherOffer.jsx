import { Pressable, StyleSheet, Text } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { formatEuro } from '../lib/home'
import { colors, fonts } from '../theme'
import { Floating } from './ExtraCard'
import PeekRow from './PeekRow'
import TimeLeft from './TimeLeft'

// Toinen keikka, kun yksi on valittuna. Napautus vaihtaa valinnan: tämä avautuu
// paneeliin ja kartalle, ja valittu siirtyy korttiin (käyttäjä 30.12.2026).
// cents: kuljettajan oma hinta, estimate: "13–17 min, 1,6 km" kuten paneelissa.
export default function OtherOffer({ gig, cents, estimate, onPress }) {
  const { status, restaurant, bidCents, customerCents, together, blocked } = gig
  const counter = status === 'counter'

  let text = estimate
  if (counter) text = <Text style={styles.strong}>Asiakas vastasi</Text>
  else if (status === 'sent') text = 'Tarjous lähetetty'
  else if (blocked) text = `${estimate}\nEi sovi matkaasi`
  else if (together) text = `${estimate}\nSopii matkaasi, +${together.extraMin} min`
  const price = counter ? customerCents : status === 'sent' ? bidCents : cents
  return (
    <Floating>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityHint="Valitse tämä keikka" style={({ pressed }) => pressed && styles.pressed}>
        <PeekRow title={restaurant.name} text={text} lines={2} value={formatEuro(price)} note={<TimeLeft until={gig.expiresAt} />}>
          <ChevronRight size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />
        </PeekRow>
      </Pressable>
    </Floating>
  )
}

const styles = StyleSheet.create({
  strong: { fontFamily: fonts.semibold, color: colors.black },
  chevron: { marginLeft: -4, marginRight: -6 },
  pressed: { opacity: 0.6 },
})
