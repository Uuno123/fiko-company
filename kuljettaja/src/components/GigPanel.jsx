import { useEffect, useState } from 'react'
import { BackHandler, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { bidInputText, parseBidInput } from '../../../frontend/src/lib/deliveryTime'
import { formatEuro } from '../lib/home'
import { measuredTrip, minuteRange } from '../lib/trip'
import { colors, rowsBox } from '../theme'
import Badge from './Badge'
import DrivePanel from './DrivePanel'
import { countText } from './Items'
import OtherOffer from './OtherOffer'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import PriceForm from './PriceForm'
import Row, { formatKm } from './Row'
import TimeLeft from './TimeLeft'
import Stops from './Stops'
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
        <Pill red={!bids} title={bids ? 'Peru' : 'Hylkää'} label={bids ? 'Peru kaikki' : 'Hylkää kaikki'} onPress={finish} />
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
            onPress={() => select(gig)}
          />
        ))}
      </View>
    </Panel>
  )
}

// place: kun keikkoja on kaksi, ravintola kertoo, kummasta on kyse.
function SentRow({ bidCents, place, expiresAt, withdraw, back }) {
  return (
    <PeekRow title={`Tarjosit ${formatEuro(bidCents)}`} text={<>{place ?? 'Odotetaan asiakasta'}, <TimeLeft until={expiresAt} /></>}>
      {back && <Pill title="Takaisin" onPress={back} />}
      <Pill title="Peru" label="Peru tarjous" onPress={withdraw} />
    </PeekRow>
  )
}

// Pieneksi vedetty tarjous, johon ei ole vielä vastattu (käyttäjä 28.12.2026).
function SmallOffer({ gig, whole, text, until }) {
  const { together, restaurant } = gig
  const time = together ? `+${together.extraMin} min` : whole && minuteRange(whole.totalMin)
  const note = together ? 'lisäaikaa' : formatKm(whole?.km)
  return <PeekRow title={restaurant.name} text={<>{text}, <TimeLeft until={until} /></>} value={time} note={note} />
}

// Matalalla näytöllä jätetään pois kaikki, mikä ei ole pakollista: hinta ja
// säädin näkyvät aina ilman vieritystä.
const TIGHT_BELOW = 720

// Kuljettajan säätämä hinta tekstinä. Asiakkaan vastaus aloittaa hinnan siitä.
const askedOf = (gig) => (gig.status === 'counter' ? gig.customerCents : null)
const draftKey = (gig) => `${gig.id}-${askedOf(gig) ?? 'own'}`
const startText = (gig) => bidInputText(askedOf(gig) ?? gig.bidCents)

// Kokonaisaika ja matka: { totalMin, km }. null, kun kartta vielä hakee reittiä.
const wholeOf = (gig, legs, now) => (legs === undefined ? null : measuredTrip(gig, legs, now))
const estimateText = (whole) => (whole ? [minuteRange(whole.totalMin), formatKm(whole.km)].filter(Boolean).join(', ') : 'Haetaan reittiä')

const factsOf = (whole) => [['Koko matka', whole ? formatKm(whole.km) : '– km'], ['Aika-arvio', whole ? minuteRange(whole.totalMin) : '– min']].filter(([, value]) => value)

// Valittu keikka (käyttäjä 30.12.2026): oma hinta, nouto, toimitus, aika ja
// säädin. Hylkää on kartan yläkulmassa. Toinen samaan aikaan tullut keikka on kortissa
// yläpuolella. Asiakkaan tarjous näkyy samassa näkymässä.
// Keikan tarjoukset: lista, oma hinta, odotus ja asiakkaan vastaus. Vaiheet: lib/gig.js.
function OfferPanel({ stage, gig, other, apart, otherActions, offers, trip, now, legs, otherLegs, back, placeBid, withdraw, acceptCustomerPrice, changePrice }) {
  const insets = useSafeAreaInsets()
  const tight = useWindowDimensions().height - insets.top - insets.bottom < TIGHT_BELOW
  const [drafts, setDrafts] = useState({}) // { [keikka ja asiakkaan hinta]: "4,50" }
  const canGoBack = trip.length > 0 || (!other && offers.length > 1)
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

  const { together, bidCents, restaurant, items } = gig
  if (stage === 'fits') {
    return (
      <Panel appear key="fits">
        <PanelHead dot={false} title="Sopii matkallesi" text={`Matka pitenee ${together.extraMin} min, yhteensä ${together.totalMin} min`} />
        <View style={styles.box}>
          <Timeline stops={together.stops} now={now} />
        </View>
        <Button title="Valitse hinta" onPress={changePrice} />
        {backLink}
      </Panel>
    )
  }

  // Kuljettaja voi vetää tarjouksen pieneksi ja katsoa karttaa. Kun tarjous on
  // lähetetty, paneeli laskeutuu itse riviksi. Asiakkaan vastaus nostaa sen takaisin.
  const sent = stage === 'sent'
  const asked = askedOf(gig)
  const whole = wholeOf(gig, legs, now)
  const textOf = (item) => drafts[draftKey(item)] ?? startText(item)
  const card = other && <OtherOffer key={other.id} gig={other} cents={parseBidInput(textOf(other)) ?? other.bidCents} estimate={estimateText(wholeOf(other, otherLegs, now))} onPress={otherActions.enlarge} />
  const hint = gig.blocked ? 'Voit tarjota, jos perut toisen tarjouksen' : apart ? 'Eri suunnissa, voit tarjota vain toiseen' : together ? null : 'Hintasi koko toimituksesta'
  return (
    <Panel
      appear
      card={card}
      key={`bid-${gig.id}`}
      swipe={!sent}
      collapsed={sent}
      peek={
        sent ? (
          <SentRow bidCents={bidCents} place={gig.number && restaurant.name} expiresAt={gig.expiresAt} withdraw={withdraw} back={canGoBack ? back : null} />
        ) : (
          <SmallOffer gig={gig} whole={whole} text={asked ? 'Asiakas vastasi' : 'Uusi kuljetus'} until={gig.expiresAt} />
        )
      }
    >
      {asked && !tight && <Badge icon="chat" title="Asiakas vastasi" color={colors.black} />}
      {together && <Badge icon="plus" title={`Sopii matkaasi, +${together.extraMin} min`} color={colors.green} />}
      <PriceForm
        text={textOf(gig)}
        onText={(text) => setDrafts((all) => ({ ...all, [draftKey(gig)]: text }))}
        bidCents={bidCents}
        askedCents={asked}
        expiresAt={gig.expiresAt}
        hint={hint}
        blocked={gig.blocked && 'Ei sovi matkaasi'}
        onSubmit={(cents) => {
          Keyboard.dismiss()
          if (cents === asked) acceptCustomerPrice()
          else placeBid(cents)
        }}
      >
        <Stops restaurant={restaurant} itemsText={countText(items)} area={gig.dropoff.area} facts={factsOf(whole)} tight={tight} />
      </PriceForm>
      {backLink}
    </Panel>
  )
}

// Keikka kartan alla tarjouksesta perille.
export default function GigPanel(props) {
  if (props.stage === 'list') return <GigList {...props} />
  if (props.stage === 'drive') return <DrivePanel {...props} />
  return <OfferPanel {...props} />
}

const styles = StyleSheet.create({
  list: rowsBox,
  box: { ...rowsBox, marginBottom: 18, borderBottomWidth: 1 },
})
