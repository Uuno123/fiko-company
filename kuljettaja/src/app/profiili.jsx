import { Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import DocumentMark from '../components/DocumentMark'
import Page from '../components/Page'
import PlainRow from '../components/PlainRow'
import { accountEnd, billingName, documentsStatus, phoneText, useDocuments, vehicleText } from '../lib/profile'
import { shortRating } from '../lib/reviews'
import { useSession } from '../lib/session'
import { colors, fonts } from '../theme'

// Profiili (käyttäjä 28.12.2026): "Hei" ja nimi toisella rivillä, dokumenttien
// tila ylimpänä rivinä ja joka rivillä oma tieto nimen alla kuten valikossa
// (29.12.2026). Ei kuvaa nimen vieressä. Uloskirjautuminen on vain valikossa.
export default function Profile() {
  const router = useRouter()
  const { courier } = useSession()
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
        {/* Ainoa dokumenttirivi: puute näkyy suoraan sen nimessä. */}
        <PlainRow title={status?.title ?? 'Dokumentit'} text={status?.text} lines={2} mark={status && <DocumentMark state={status.state} />} onPress={open('/profiili/dokumentit')} />
        <PlainRow title="Julkinen profiili" text={shortRating(courier) ?? 'Uusi kuljettaja'} onPress={open('/julkinen')} />
        <PlainRow title="Nimi ja kuva" text={courier.name?.trim() || 'Ei lisätty'} onPress={open('/profiili/nimi')} />
        <PlainRow title="Yhteystiedot" text={phoneText(courier) || 'Ei puhelinnumeroa'} onPress={open('/profiili/yhteystiedot')} />
        <PlainRow title="Kulkuneuvo" text={vehicleText(courier)} onPress={open('/profiili/kulkuneuvo')} />
        <PlainRow title="Laskutus" text={billing || 'Ei lisätty'} onPress={open('/profiili/laskutus')} />
        {/* Selaimessa ei ole puhelimen asetuksia. */}
        {Platform.OS !== 'web' && <PlainRow title="Asetukset" text="Sijainti ja ilmoitukset" onPress={() => Linking.openSettings().catch(() => {})} />}
      </View>
    </Page>
  )
}

const styles = StyleSheet.create({
  name: { marginBottom: 6, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: colors.black },
  dot: { color: colors.red },
})
