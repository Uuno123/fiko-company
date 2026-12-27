import { StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Page from '../../components/Page'
import { BodyText } from '../../components/ui'
import { accountEnd, billingName, cityName, phoneText, publicName, useDocuments, vehicleName } from '../../lib/profile'
import { useSession } from '../../lib/session'
import { colors, fonts } from '../../theme'

// Profiilin yhden rivin tiedot kuten verkkosivun Omat tiedot: harmaa nimi, alla arvo. Muokkaus lisätään näihin myöhemmin.
const PARTS = {
  nimi: ['Nimi ja kuva', (courier) => [[courier.name, 'Koko nimi'], [publicName(courier), 'Nimi asiakkaalle'], [courier.photo_path ? 'Lisätty' : '', 'Kuva']]],
  yhteystiedot: ['Yhteystiedot', (courier) => [[phoneText(courier), 'Puhelin'], [courier.email, 'Sähköposti']]],
  kulkuneuvo: ['Kulkuneuvo', (courier) => [[vehicleName(courier), 'Kulkuneuvo'], [cityName(courier), 'Kaupunki']]],
  laskutus: [
    'Laskutus',
    (courier) => {
      const account = accountEnd(courier)
      return [[billingName(courier), 'Laskutustapa'], ...(courier.billing_method === 'own_company' ? [[courier.business_id, 'Y-tunnus']] : []), [account && `Päättyy ${account}`, 'Tilinumero']]
    },
  ],
}

export default function ProfilePart() {
  const { osa } = useLocalSearchParams()
  const { courier } = useSession()
  if (osa === 'dokumentit') return <Documents courier={courier} />
  const [title, rows] = PARTS[osa] ?? ['Profiili', () => []]
  return (
    <Page title={title}>
      <List rows={rows(courier).map(([value, label]) => [value || 'Ei lisätty', label])} />
    </Page>
  )
}

function Documents({ courier }) {
  const { documents, failed } = useDocuments(courier)
  return (
    <Page title="Dokumentit">
      {documents ? <List rows={documents.map(({ title, text }) => [text, title])} /> : failed && <BodyText>Dokumentteja ei saatu haettua. Tarkista netti ja avaa sivu uudelleen.</BodyText>}
    </Page>
  )
}

function List({ rows }) {
  return (
    <View>
      {rows.map(([value, label], index) => (
        <View key={label} style={[styles.row, index > 0 && styles.divider]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { gap: 3, paddingVertical: 15 },
  divider: { borderTopWidth: 1, borderColor: colors.line },
  value: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.2, color: colors.black },
  label: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.gray },
})
