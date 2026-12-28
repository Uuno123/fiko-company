import { useEffect } from 'react'
import { BackHandler, Keyboard, Platform, StyleSheet, View } from 'react-native'
import { splitAddress } from '../lib/address'
import { formatEuro } from '../lib/home'
import { clock } from '../lib/now'
import { measuredTrip, minuteRange } from '../lib/trip'
import { colors, rowsBox } from '../theme'
import Badge from './Badge'
import DrivePanel from './DrivePanel'
import { Place } from './GigParts'
import { countText } from './Items'
import Panel from './Panel'
import PanelHead from './PanelHead'
import PeekRow from './PeekRow'
import PriceForm from './PriceForm'
import Row, { formatKm } from './Row'
import TimeLeft from './TimeLeft'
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

function SentRow({ bidCents, expiresAt, withdraw, back }) {
  return (
    <PeekRow title={`Tarjosit ${formatEuro(bidCents)}`} text={<>Odotetaan asiakasta, <TimeLeft until={expiresAt} /></>}>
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

// Matka ja aika vierekkäin: [otsikko, arvo]. Lisäkeikasta
// kerrotaan, paljonko se pidentää matkaa. whole puuttuu, kun kartta vielä hakee reittiä.
function gigFacts({ id, trip, together }, whole, now) {
  if (together) {
    const dropoff = together.stops.find((stop) => stop.gig.id === id && stop.kind === 'dropoff')
    return [
      ['Lisää matkaan', `+${together.extraMin} min`],
      ['Perillä', clock(now + dropoff.arriveMin * 60_000)],
    ]
  }
  const time = ['Aika-arvio', whole ? minuteRange(whole.totalMin) : '– min']
  const km = whole ? formatKm(whole.km) : trip.deliveryKm != null && '– km'
  return km ? [['Koko matka', km], time] : [time]
}

// Uusi keikka käyttäjän valitseman kuvan mukaan (28.12.2026): oma hinta ylimpänä, ravintola,
// osoite ja tuotteiden määrä, matka ja aika. Hylkää on kartan oikeassa yläkulmassa
// (app/index.jsx). Asiakkaan tarjous näkyy samassa näkymässä.
// Keikan tarjoukset: lista, oma hinta, odotus ja asiakkaan vastaus. Vaiheet: lib/gig.js.
function OfferPanel({ stage, gig, offers, trip, now, legs, back, placeBid, withdraw, acceptCustomerPrice, changePrice }) {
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

  const { together, bidCents, customerCents, restaurant, items } = gig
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
  const asked = gig.status === 'counter' ? customerCents : null
  // undefined: kartta hakee reittiä.
  const whole = legs === undefined ? null : measuredTrip(gig, legs, now)
  return (
    <Panel
      appear
      key={`bid-${gig.id}`}
      swipe={!sent}
      collapsed={sent}
      peek={
        sent ? (
          <SentRow bidCents={bidCents} expiresAt={gig.expiresAt} withdraw={withdraw} back={canGoBack ? back : null} />
        ) : (
          <SmallOffer gig={gig} whole={whole} text={asked ? 'Asiakas vastasi' : 'Uusi kuljetus'} until={gig.expiresAt} />
        )
      }
    >
      {asked && <Badge icon="chat" title="Asiakas vastasi" color={colors.black} />}
      {together && <Badge icon="plus" title="Sopii matkaasi" color={colors.green} />}
      <PriceForm
        key={asked ?? 'own'}
        bidCents={bidCents}
        askedCents={asked}
        expiresAt={gig.expiresAt}
        onSubmit={(cents) => {
          Keyboard.dismiss()
          if (cents === asked) acceptCustomerPrice()
          else placeBid(cents)
        }}
      >
        <Place title={restaurant.name} text={[splitAddress(restaurant.address).street, countText(items)].filter(Boolean).join(', ')} facts={gigFacts(gig, whole, now)} />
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
