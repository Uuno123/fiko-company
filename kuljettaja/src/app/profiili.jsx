import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { UserRound } from 'lucide-react-native'
import Bag from '../components/Bag'
import Page from '../components/Page'
import SolidIcon from '../components/SolidIcon'
import { isBike } from '../lib/navigation'
import { accountEnd, billingName, documentsStatus, useDocuments } from '../lib/profile'
import { useSession } from '../lib/session'
import { colors, fonts } from '../theme'

// Profiili lähes samanlaisena kuin Uber Eatsin tilisivu (käyttäjän kuva
// 28.12.2026): "Hei", nimi toisella rivillä ja harmaa
// ympyrä, ilmoitus ja rivit täytetyillä ikoneilla
// ja ohuilla viivoilla.
// Tekstit samat kuin etusivulla (24 lihava, 16 ja harmaa 14).
// Ei kolmea laatikkoa eikä alareunan kotia ja hakua. Takaisin nuolesta.
export default function Profile() {
  const router = useRouter()
  const { courier, signOut } = useSession()
  const status = documentsStatus(useDocuments(courier))
  const account = accountEnd(courier)
  const billing = [billingName(courier), account && `tili päättyy ${account}`].filter(Boolean).join(', ')
  const open = (path) => () => router.push(path)
  return (
    <Page>
      <View>
        <View style={styles.top}>
          <Text style={styles.name} numberOfLines={3} accessibilityRole="header">
            {['Hei', courier.name?.trim()].filter(Boolean).join('\n')}
            <Text style={styles.dot}>.</Text>
          </Text>
          <Pressable onPress={open('/profiili/nimi')} accessibilityRole="button" accessibilityLabel="Omat tiedot" style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>
            <UserRound size={25} strokeWidth={2.2} color={colors.white} />
          </Pressable>
        </View>
        {status && (
          <Pressable onPress={open('/profiili/dokumentit')} accessibilityRole="button" style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
            <View style={styles.main}>
              <Text style={styles.bannerTitle}>{status.title}</Text>
              <Text style={styles.small}>{status.text}</Text>
            </View>
            <Bag />
          </Pressable>
        )}
        <Item icon="eye" title="Julkinen profiili" onPress={open('/julkinen')} first />
        <Item icon="person" title="Nimi ja kuva" onPress={open('/profiili/nimi')} />
        <Item icon="phone" title="Yhteystiedot" onPress={open('/profiili/yhteystiedot')} />
        <Item icon={isBike(courier.vehicle) ? 'bike' : 'car'} title="Kulkuneuvo" onPress={open('/profiili/kulkuneuvo')} />
        <Item icon="briefcase" title="Laskutus" text={billing || 'Ei lisätty'} onPress={open('/profiili/laskutus')} />
        <Item icon="document" title="Dokumentit" onPress={open('/profiili/dokumentit')} />
        {/* Selaimessa ei ole puhelimen asetuksia. */}
        {Platform.OS !== 'web' && <Item icon="settings" title="Asetukset" onPress={() => Linking.openSettings().catch(() => {})} />}
        <Item icon="exit" title="Kirjaudu ulos" onPress={signOut} />
      </View>
    </Page>
  )
}

function Item({ icon, title, text, onPress, first = false }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.item, !first && styles.divider, pressed && styles.pressed]}>
      <SolidIcon name={icon} size={19} />
      <View style={styles.main}>
        <Text style={styles.title}>{title}</Text>
        {text && (
          <Text style={styles.small} numberOfLines={1}>
            {text}
          </Text>
        )}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  name: { flex: 1, minWidth: 0, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: colors.black },
  dot: { color: colors.red },
  circle: { flexShrink: 0, width: 58, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29, backgroundColor: '#737371' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, paddingVertical: 10, paddingLeft: 16, paddingRight: 14, borderRadius: 12, backgroundColor: '#f5f5f4' },
  main: { flex: 1 },
  bannerTitle: { marginBottom: 2, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  item: { flexDirection: 'row', alignItems: 'center', gap: 22, minHeight: 52, paddingVertical: 7, paddingLeft: 6 },
  divider: { borderTopWidth: 1, borderColor: colors.line },
  title: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  pressed: { opacity: 0.6 },
})
