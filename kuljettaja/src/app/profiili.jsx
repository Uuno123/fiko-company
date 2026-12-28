import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import DocumentMark from '../components/DocumentMark'
import Page from '../components/Page'
import PlainRow from '../components/PlainRow'
import { accountEnd, billingName, documentsStatus, useDocuments } from '../lib/profile'
import { useSession } from '../lib/session'
import { colors, fonts } from '../theme'

// Profiili (käyttäjä 28.12.2026): "Hei" ja nimi toisella rivillä, dokumenttien
// ilmoitus ja samat rivit kuin muilla sivuilla. Ei kuvaa eikä harmaata ukkelia
// nimen vieressä.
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
        <Text style={styles.name} numberOfLines={3} accessibilityRole="header">
          {['Hei', courier.name?.trim()].filter(Boolean).join('\n')}
          <Text style={styles.dot}>.</Text>
        </Text>
        {status && (
          <Pressable onPress={open('/profiili/dokumentit')} accessibilityRole="button" style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
            <View style={styles.main}>
              <Text style={styles.bannerTitle}>{status.title}</Text>
              <Text style={styles.small}>{status.text}</Text>
            </View>
            <DocumentMark state={status.state} />
          </Pressable>
        )}
        <PlainRow title="Julkinen profiili" onPress={open('/julkinen')} />
        <PlainRow title="Nimi ja kuva" onPress={open('/profiili/nimi')} />
        <PlainRow title="Yhteystiedot" onPress={open('/profiili/yhteystiedot')} />
        <PlainRow title="Kulkuneuvo" onPress={open('/profiili/kulkuneuvo')} />
        <PlainRow title="Laskutus" text={billing || 'Ei lisätty'} onPress={open('/profiili/laskutus')} />
        <PlainRow title="Dokumentit" onPress={open('/profiili/dokumentit')} />
        {/* Selaimessa ei ole puhelimen asetuksia. */}
        {Platform.OS !== 'web' && <PlainRow title="Asetukset" onPress={() => Linking.openSettings().catch(() => {})} />}
        <Pressable onPress={signOut} accessibilityRole="button" style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}>
          <Text style={styles.signOutText}>Kirjaudu ulos</Text>
        </Pressable>
      </View>
    </Page>
  )
}

const styles = StyleSheet.create({
  name: { marginBottom: 20, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: colors.black },
  dot: { color: colors.red },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, paddingVertical: 10, paddingLeft: 16, paddingRight: 14, borderRadius: 12, backgroundColor: '#f5f5f4' },
  main: { flex: 1 },
  bannerTitle: { marginBottom: 2, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  // Sama kuin valikossa.
  signOut: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 48, marginTop: 20 },
  signOutText: { fontFamily: fonts.medium, fontSize: 15, color: colors.gray },
  pressed: { opacity: 0.6 },
})
