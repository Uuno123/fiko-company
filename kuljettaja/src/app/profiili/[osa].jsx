import { View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Page from '../../components/Page'
import PlainRow from '../../components/PlainRow'
import { BodyText, Button } from '../../components/ui'
import { FIELDS, useChanges } from '../../lib/changes'
import { accountEnd, billingName, cityName, phoneText, publicName, useDocuments, vehicleText } from '../../lib/profile'
import { useSession } from '../../lib/session'

// Profiilin yhden rivin tiedot. Muutettava tieto: [kentän nimi (FIELDS), arvo], muu tieto:
// [null, arvo, selite].
const PARTS = {
  nimi: ['Nimi ja kuva', (courier) => [['name', courier.name], [null, publicName(courier), 'Nimi asiakkaalle'], [null, courier.photo_path && 'Lisätty', 'Kuva']]],
  yhteystiedot: ['Yhteystiedot', (courier) => [['phone', phoneText(courier)], ['email', courier.email]]],
  kulkuneuvo: ['Kulkuneuvo', (courier) => [['vehicle', courier.vehicle && vehicleText(courier)], [null, cityName(courier), 'Kaupunki']]],
  laskutus: [
    'Laskutus',
    (courier) => {
      const account = accountEnd(courier)
      return [['billing_method', billingName(courier)], ...(courier.billing_method === 'own_company' ? [['business_id', courier.business_id]] : []), ['iban', account && `Päättyy ${account}`]]
    },
  ],
}

export default function ProfilePart() {
  const { osa } = useLocalSearchParams()
  if (osa === 'dokumentit') return <Documents />
  const [title, rows] = PARTS[osa] ?? ['Profiili', () => []]
  return <Details title={title} rows={rows} />
}

function Details({ title, rows }) {
  const router = useRouter()
  const { courier } = useSession()
  const changeFor = useChanges()
  return (
    <Page title={title} fallback="/profiili">
      <View>
        {rows(courier).map(([field, value, label]) => {
          const change = field && changeFor(field)
          // Muutosta ei voi tehdä uudelleen, ennen kuin edellinen on tarkistettu.
          const open = field && !change?.pending ? () => router.push(`/profiili/muuta/${field}`) : undefined
          return <PlainRow key={field ?? label} title={label ?? FIELDS[field].title} text={[value || 'Ei lisätty', change?.text].filter(Boolean).join('\n')} lines={0} onPress={open} />
        })}
      </View>
    </Page>
  )
}

function Documents() {
  const router = useRouter()
  const { courier } = useSession()
  const { documents, failed } = useDocuments(courier)
  if (!documents) return <Page title="Dokumentit" fallback="/profiili">{failed && <BodyText>Dokumentteja ei saatu haettua. Tarkista netti ja avaa sivu uudelleen.</BodyText>}</Page>
  return (
    <Page title="Dokumentit" fallback="/profiili">
      <View>
        {documents.map(({ type, title, text }) => (
          <PlainRow key={type} title={title} text={text} lines={0} />
        ))}
      </View>
      {/* Kuvan lähetys sovelluksesta puuttuu vielä: siihen asti apu on tuessa. */}
      {documents.some(({ status }) => ['missing', 'rejected'].includes(status)) && <Button title="Kysy tuelta" light onPress={() => router.push('/tuki/dokumentit')} />}
    </Page>
  )
}
