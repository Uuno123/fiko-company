import { useEffect } from 'react'
import { BackHandler, Keyboard, Platform, StyleSheet, Text, View } from 'react-native'
import { ArrowRight } from 'lucide-react-native'
import { formatEuro } from '../lib/home'
import { colors, fonts } from '../theme'
import DrivePanel from './DrivePanel'
import { ItemsRow } from './Items'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import PriceForm from './PriceForm'
import Row, { formatKm } from './Row'
import Timeline from './Timeline'
import { Button, Pill, TextButton } from './ui'

const NOTES = { sent: 'tarjottu', counter: 'vastatarjous' }

function rowValue(gig) {
  if (gig.status === 'sent') return formatEuro(gig.bidCents)
  if (gig.status === 'counter') return formatEuro(gig.customerCents)
  return gig.together ? `+${gig.together.extraMin} min` : `${gig.trip.totalMin} min`
}

function rowNote(gig) {
  if (NOTES[gig.status]) return NOTES[gig.status]
  if (gig.together) return 'lisäaikaa'
  return gig.trip.deliveryKm == null ? '' : formatKm(gig.trip.approachKm + gig.trip.deliveryKm)
}

function listTexts(offers) {
  const bids = offers.filter((gig) => gig.status !== 'new').length
  if (offers.some((gig) => gig.status === 'counter')) return ['Asiakas vastasi', 'Avaa keikka ja vastaa hintaan.']
  if (bids > 1) return ['Odota vastausta', 'Tarjouksesi on lähetetty asiakkaille.']
  if (bids) return ['Tarjous lähetetty', 'Voit lisätä samalle matkalle sopivan keikan.']
  return [`${offers.length} uutta keikkaa`, 'Ensimmäinen valintasi määrää matkan.']
}

// Monta keikkaa yhtä aikaa. Numero on sama kuin kartan merkissä.
function GigList({ offers, select, finish }) {
  const [title, text] = listTexts(offers)
  const bids = offers.some((gig) => gig.status !== 'new')
  return (
    <Panel appear>
      <PanelHead title={title} text={text}>
        <Pill title={bids ? 'Peru' : 'Ohita'} label={bids ? 'Peru kaikki' : 'Ohita kaikki'} onPress={finish} />
      </PanelHead>
      <View style={styles.list}>
        {offers.map((gig, index) => (
          <Row
            key={gig.id}
            number={index + 1}
            title={gig.restaurant.name}
            text={`Nouto ${formatKm(gig.trip.approachKm)}, ${gig.dropoff.area}`}
            value={rowValue(gig)}
            note={rowNote(gig)}
            strongNote={gig.status === 'counter'}
            last={index === offers.length - 1}
            onPress={() => select(gig)}
          />
        ))}
      </View>
    </Panel>
  )
}

function SentRow({ bidCents, withdraw, back }) {
  return (
    <PeekRow title={`Tarjosit ${formatEuro(bidCents)}`} text="Odotetaan asiakasta">
      {back && <Pill title="Takaisin" onPress={back} />}
      <Pill title="Peru" label="Peru tarjous" onPress={withdraw} />
    </PeekRow>
  )
}

// "Kauppakatu 30, 2,7 km, noin 19 min": ravintolan osoite ja koko matka,
// odotus ravintolassa mukana ajassa.
function tripText({ trip, together, restaurant }) {
  const km = trip.deliveryKm == null ? '' : formatKm(trip.approachKm + trip.deliveryKm)
  const texts = together ? [`matka pitenee ${together.extraMin} min`] : [km, `noin ${trip.totalMin} min`]
  return [restaurant.address, ...texts].filter(Boolean).join(', ')
}

// Uusi keikka (käyttäjän valinta demoista 27.12.2026): mistä minne isolla kuten
// Keikat-sivulla, Ohita ylhäällä ja hinta vasemmalla. Asiakkaan tarjous näkyy
// samassa näkymässä kaikkine tietoineen.
// Keikan tarjoukset: lista, oma hinta, odotus ja asiakkaan vastaus. Vaiheet: lib/gig.js.
function OfferPanel({ stage, gig, offers, trip, now, back, placeBid, withdraw, acceptCustomerPrice, changePrice, skip }) {
  const canGoBack = trip.length > 0 || offers.length > 1
  const backTitle = trip.length ? 'Takaisin matkalle' : 'Kaikki keikat'
  const backLink = canGoBack && <TextButton title={backTitle} onPress={back} />

  // Androidin takaisin-nappi palaa keikasta listalle tai matkalle.
  useEffect(() => {
    if (!canGoBack || Platform.OS !== 'android') return undefined
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back()
      return true
    })
    return () => listener.remove()
  })

  const { together, bidCents, customerCents, restaurant, dropoff } = gig
  if (stage === 'fits') {
    return (
      <Panel appear key="fits">
        <PanelHead title="Sopii matkallesi" text={`Matka pitenee ${together.extraMin} min, yhteensä ${together.totalMin} min`}>
          <Pill title="Ohita" label="Ohita keikka" onPress={skip} />
        </PanelHead>
        <View style={styles.box}>
          <Timeline stops={together.stops} now={now} />
        </View>
        <Button title="Valitse hinta" onPress={changePrice} />
        {backLink}
      </Panel>
    )
  }

  // Kun tarjous on lähetetty, sama paneeli laskeutuu riviksi ja kartta saa tilan.
  // Asiakkaan vastaus nostaa sen takaisin.
  const asked = gig.status === 'counter' ? customerCents : null
  return (
    <Panel
      appear
      key={`bid-${gig.id}`}
      collapsed={stage === 'sent'}
      peek={<SentRow bidCents={bidCents} withdraw={withdraw} back={canGoBack ? back : null} />}
    >
      <View style={styles.head}>
        <Text style={[styles.place, styles.fill]} numberOfLines={1} accessibilityRole="header">
          {restaurant.name}
        </Text>
        <Pill title="Ohita" label="Ohita keikka" onPress={skip} />
      </View>
      <View style={styles.to}>
        <ArrowRight size={20} strokeWidth={2} color={colors.black} />
        <Text style={[styles.place, styles.fill]} numberOfLines={1}>
          {dropoff.area}
        </Text>
      </View>
      <Text style={styles.trip}>{tripText(gig)}</Text>
      <ItemsRow items={gig.items} readyMin={gig.prepMin} />
      <PriceForm
        key={asked ?? 'own'}
        bidCents={bidCents}
        askedCents={asked}
        onSubmit={(cents) => {
          Keyboard.dismiss()
          if (cents === asked) acceptCustomerPrice()
          else placeBid(cents)
        }}
      />
      {backLink}
    </Panel>
  )
}

// Keikka kartan alla tarjouksesta perille.
export default function GigPanel(props) {
  if (props.stage === 'list') return <GigList {...props} />
  if (props.stage === 'drive' || props.stage === 'done') return <DrivePanel {...props} />
  return <OfferPanel {...props} />
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  place: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 30, letterSpacing: -0.6, color: colors.black },
  to: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trip: { marginTop: 4, marginBottom: 14, fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  list: { borderTopWidth: 1, borderColor: colors.line },
  box: { marginBottom: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
})
