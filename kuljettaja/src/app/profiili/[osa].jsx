import { View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Detail from '../../components/Detail'
import Page from '../../components/Page'
import { BodyText } from '../../components/ui'
import { accountEnd, billingName, cityName, phoneText, publicName, useDocuments, vehicleText } from '../../lib/profile'
import { useSession } from '../../lib/session'

// Profiilin yhden rivin tiedot: harmaa selite, alla tieto. Muokkaus lisätään näihin myöhemmin.
const PARTS = {
  nimi: ['Nimi ja kuva', (courier) => [[courier.name, 'Koko nimi'], [publicName(courier), 'Nimi asiakkaalle'], [courier.photo_path ? 'Lisätty' : '', 'Kuva']]],
  yhteystiedot: ['Yhteystiedot', (courier) => [[phoneText(courier), 'Puhelin'], [courier.email, 'Sähköposti']]],
  kulkuneuvo: ['Kulkuneuvo', (courier) => [[vehicleText(courier), 'Kulkuneuvo'], [cityName(courier), 'Kaupunki']]],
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
    <Page title={title} fallback="/profiili">
      <List rows={rows(courier).map(([value, label]) => [value || 'Ei lisätty', label])} />
    </Page>
  )
}

function Documents({ courier }) {
  const { documents, failed } = useDocuments(courier)
  return (
    <Page title="Dokumentit" fallback="/profiili">
      {documents ? <List rows={documents.map(({ title, text }) => [text, title])} /> : failed && <BodyText>Dokumentteja ei saatu haettua. Tarkista netti ja avaa sivu uudelleen.</BodyText>}
    </Page>
  )
}

function List({ rows }) {
  return (
    <View>
      {rows.map(([value, label]) => (
        <Detail key={label} label={label} text={value} />
      ))}
    </View>
  )
}
