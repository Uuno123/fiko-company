import { useEffect, useMemo, useState } from 'react'
import { Vibration } from 'react-native'
import { clampBidCents } from '../../../frontend/src/lib/deliveryTime'
import { agreedDropoff, exampleElsewhere, exampleGigs, exampleOnTheWay, exampleStart } from './exampleGigs'
import { useNow } from './now'
import { driveOrder, planDrive, planTogether, planTrip, prepMinutes, remainingOrder } from './trip'

// ESIMERKKI (27.12.2026): keikan koko kulku ilman palvelinta. Vaiheet vastaavat
// tietokantaa (0043, 0044, 0058), joten oikeat keikat kytketään tähän tiedostoon.
// Keikan status:
//   'new'           kuljettaja miettii hintaa
//   'sent'          tarjous lähetetty, asiakas valitsee
//   'counter'       asiakas tarjosi omaa hintaansa
//   'toRestaurant'  hinnasta sovittu: hae ruoka (assigned)
//   'atRestaurant'  ravintolassa: tilausnumero (at_restaurant)
//   'toCustomer'    ruoka mukana (picked_up)
//   'delivered'
// Ensimmäinen keikka, johon kuljettaja tarjoaa, määrää matkan (käyttäjän päätös
// 27.12.2026): sen jälkeen näkyvät vain samalle matkalle sopivat, ja keikkoja
// voi olla enintään MAX_GIGS. Jos tarjous peruuntuu, muut tulevat takaisin.
// HUOM: palvelin sallii vielä vain yhden tarjouksen ja yhden keikan kerrallaan
// (bid_pending_elsewhere, courier_busy).
//
// Uusia tilauksia voi tulla kaksi samaan aikaan. Kun kuljettaja hakee ruokaa, hänelle
// tarjotaan vielä toinen, jos se on samalla matkalla (käyttäjän pyyntö
// 27.12.2026). Se näkyy pienenä korttina ajon päällä (ExtraCard).
// Kahdesta keikasta yksi on isona ja toinen kortissa sen yläpuolella (käyttäjä
// 30.12.2026). Iso ei vaihdu itsestään, kun kuljettaja on avannut sen.
const MAX_GIGS = 2
const LIST_FROM = 3
const ARRIVES_MS = 4000
const AGAIN_MS = 10_000
const ANSWER_MS = 3500
// Jos matkalle sopii toinenkin keikka, siihen ehtii tarjota ennen vastausta.
const ANSWER_SLOW_MS = 10_000
const ON_THE_WAY_MS = 7000
const ADDED_SHOWN_MS = 5000
const BUZZ = [0, 250, 150, 250]

const EXAMPLE_LATE_MS = 20_000
const DRIVING = ['toRestaurant', 'atRestaurant', 'toCustomer', 'delivered']
const isAgreed = (gig) => DRIVING.includes(gig.status)
// Hinnasta sovittu: ruoan valmistus alkaa ja kuljettaja lähtee heti hakemaan.
// Asiakkaan osoite ja yhteystiedot tulevat vasta nyt, kuten palvelimelta (0058).
// readyAt: ravintolan arvio, doneAt: ravintola merkitsi ruoan valmiiksi. Esimerkissä se
// tapahtuu hieman arvion jälkeen. Oikeilla keikoilla merkintä puuttuu vielä tietokannasta.
function agreed(gig, cents) {
  const readyAt = Date.now() + prepMinutes(gig) * 60_000
  return { status: 'toRestaurant', dropoff: { ...gig.dropoff, ...agreedDropoff(gig) }, bidCents: cents, readyAt, doneAt: readyAt + EXAMPLE_LATE_MS }
}
const patch = (state, id, next, values) =>
  state && { ...state, ...values, gigs: state.gigs.map((item) => (item.id === id ? { ...item, ...next } : item)) }
const CLOSED = { open: null, editing: false }
const isBid = (gig) => gig.status === 'sent' || gig.status === 'counter'

export function useGig({ online, position: phonePosition, vehicle }) {
  // open: avattu keikka, editing: hinnan kirjoitus janan tai asiakkaan tarjouksen jälkeen,
  // at: esimerkissä puhelin ei liiku, joten sijainti siirtyy pysähdykseltä toiselle
  const [state, setState] = useState(null) // { gigs, open, front, editing, at, extraSent, added }
  const [rounds, setRounds] = useState(0)
  const now = useNow()
  const position = state?.at ?? phonePosition
  const ctx = { position, vehicle, now }

  const view = (values) => setState((s) => s && { ...s, ...CLOSED, ...values })
  // Muutos ja paluu listalle tai matkalle.
  const change = (id, next, values) => setState((s) => patch(s, id, next, { ...CLOSED, ...values }))
  const finish = () => {
    setState(null)
    setRounds((n) => n + 1)
  }

  // Ajo loppui (ajastettu lopetus): sovittu keikka ja lähetetty tarjous jatkuvat,
  // mutta tarjous, johon kuljettaja ei ole vastannut, poistuu.
  if (!online && state?.gigs.every((item) => item.status === 'new')) setState(null)

  const searching = online && !state && Boolean(position)
  useEffect(() => {
    if (!searching) return undefined
    const timer = setTimeout(
      () => {
        Vibration.vibrate(BUZZ)
        const at = exampleStart(position)
        // Kaksi keikkaa samalla hetkellä samalle näytölle (käyttäjä 30.12.2026). Joka
        // toisella kerralla ne ovat eri suunnissa.
        const second = rounds % 2 ? exampleElsewhere : exampleOnTheWay
        const [first] = exampleGigs({ position: at ?? position, vehicle, now: Date.now() }, 1)
        setState({ gigs: first ? [first, second(first)].map((gig, index) => ({ ...gig, number: index + 1 })) : [], open: null, editing: false, at, extraSent: false, added: null })
      },
      rounds ? AGAIN_MS : ARRIVES_MS,
    )
    return () => clearTimeout(timer)
    // Sijainnin päivitys ei saa aloittaa odotusta alusta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, rounds])

  const all = position ? (state?.gigs ?? []) : []
  const trip = all.filter(isAgreed)
  const bids = all.filter(isBid).sort((a, b) => a.bidAt - b.bidAt)
  const chosen = trip[0] ?? bids[0] ?? null
  // Lisää keikkoja voi ottaa vain ennen ensimmäistä noutoa.
  const open = trip.length + bids.length < MAX_GIGS && trip.every((item) => item.status === 'toRestaurant' || item.status === 'atRestaurant')
  const offers = all
    .filter((item) => !isAgreed(item))
    .map((item) => ({ ...item, trip: planTrip(item, ctx), together: chosen && item.status === 'new' ? (open ? planTogether(chosen, item, ctx) : null) : null }))
    // blocked: toiseen on tarjottu, eikä tämä sovi samaan matkaan. Se näkyy yhä, koska
    // siihen voi tarjota, jos ensimmäinen peruuntuu. Ajon aikana sitä ei näytetä.
    .map((item) => ({ ...item, blocked: Boolean(chosen) && item.status === 'new' && !item.together }))
    .filter((item) => !item.blocked || !trip.length)

  // Seuraava asiakkaan vastaus: asiakas tinkii kerran ja hyväksyy sitten.
  const next = (state?.gigs ?? []).filter((item) => item.status === 'sent').sort((a, b) => a.answerAt - b.answerAt)[0]
  useEffect(() => {
    if (!next) return undefined
    const timer = setTimeout(
      () => {
        Vibration.vibrate(BUZZ)
        const done = !next.haggles || next.customerCents || next.bidCents <= 300
        const answer = done ? agreed(next, next.bidCents) : { status: 'counter', customerCents: clampBidCents(next.bidCents - 70) }
        // Sovittu keikka avautuu heti. Vastatarjous ei keskeytä toisen hinnan kirjoittamista.
        setState((s) => patch(s, next.id, answer, done ? { ...CLOSED, added: s?.gigs.some(isAgreed) ? next.id : null } : null))
      },
      Math.max(0, next.answerAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [next])

  // Kesken matkan tulee uusi keikka, jos kuljettajalla on vain yksi.
  const alone = online && MAX_GIGS > 1 && trip.length === 1 && !offers.length && trip[0].status === 'toRestaurant' && !state.extraSent ? trip[0] : null
  useEffect(() => {
    if (!alone) return undefined
    const timer = setTimeout(() => {
      Vibration.vibrate(BUZZ)
      setState((s) => s && { ...s, extraSent: true, gigs: [...s.gigs, exampleOnTheWay(alone)] })
    }, ON_THE_WAY_MS)
    return () => clearTimeout(timer)
  }, [alone])

  const added = trip.find((item) => item.id === state.added) ?? null
  const addedId = added?.id
  useEffect(() => {
    if (!addedId) return undefined
    const timer = setTimeout(() => setState((s) => s && { ...s, added: null }), ADDED_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [addedId])

  // Aika on sama koko neuvottelun ajan. Kun se loppuu, keikka poistuu, vaikka
  // vastausta odotettaisiin vielä. Muut keikat jatkuvat.
  const expiring = (state?.gigs ?? []).filter((item) => !isAgreed(item)).sort((a, b) => a.expiresAt - b.expiresAt)[0]
  const expiringId = expiring?.id
  const expiresAt = expiring?.expiresAt
  const last = state?.gigs.length === 1
  useEffect(() => {
    if (!expiringId) return undefined
    const timer = setTimeout(
      () => {
        if (last) finish()
        else setState((s) => s && { ...s, open: s.open === expiringId ? null : s.open, editing: s.open === expiringId ? false : s.editing, gigs: s.gigs.filter((item) => item.id !== expiringId) })
      },
      Math.max(0, expiresAt - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [expiringId, expiresAt, last])

  // Ajojärjestys lasketaan vain, kun matkalle tulee uusi keikka: se ei saa
  // vaihtua kesken ajon. Ajat päivittyvät koko ajan.
  const tripKey = trip.map((item) => item.id).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => (trip.length ? planDrive(trip, ctx).order : []), [tripKey])
  const stops = driveOrder(remainingOrder(order, trip), trip, ctx).stops

  // Milloin kuljettajan pitää olla seuraavassa pysähdyksessä. Lasketaan uudelleen joka
  // osuuden alussa, joten ravintolan viivästys ei tee kuljettajasta myöhäistä, ja
  // ravintolassa riittää olla, kun ruoka valmistuu. Oikeilla keikoilla
  // courier_arrive_by ja delivery_eta (0043).
  const heading = stops[0]
  const promisedAt = useMemo(
    () => heading && Math.max(now + heading.arriveMin * 60_000, heading.kind === 'pickup' ? heading.gig.readyAt : 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tripKey, heading?.id],
  )

  // Isona on kuljettajan valitsema keikka tai ensimmäinen. Mikään ei vaihda paikkaa
  // itsestään, kun asiakas vastaa. Yli kahdesta valitaan listalta.
  const main = offers.find((item) => item.id === state.front) ?? (offers.length < LIST_FROM ? offers[0] : null)
  const gig = offers.find((item) => item.id === state.open) ?? (trip.length ? null : main) ?? null
  // Toinen keikka korttina ison yläpuolella.
  const other = (gig && !trip.length && offers.find((item) => item.id !== gig.id)) || null
  // Ajon aikana napit koskevat matkalle tarjottua keikkaa, vaikka sitä ei ole avattu.
  const extra = trip.length ? (offers[0] ?? null) : null
  const target = gig ?? extra
  let stage = null
  // 'fits': samalle matkalle sopivasta näytetään ensin jana, sitten hinta.
  if (gig) stage = state.editing ? 'new' : gig.together && trip.length ? 'fits' : gig.status
  else if (trip.length) stage = 'drive'
  else if (offers.length) stage = 'list'

  // Hinnan sopiminen yhdestä keikasta: isona olevasta tai kortissa näkyvästä.
  // Kahdesta uudesta voi tarjota vain toiseen, jos ne eivät sovi samaan matkaan.
  const apart = Boolean(gig && other && !chosen && !planTogether(gig, other, ctx))
  const actionsFor = (item) => ({
    placeBid: (cents) => {
      const rest = all.filter(({ id, status }) => id !== item.id && status === 'new')
      const room = !chosen && rest.some((one) => planTogether(item, one, ctx))
      const at = Date.now()
      change(item.id, { status: 'sent', bidCents: cents, bidAt: item.bidAt ?? at, answerAt: at + (room ? ANSWER_SLOW_MS : ANSWER_MS) })
    },
    withdraw: () => change(item.id, { status: 'new', customerCents: null, bidAt: null }),
    acceptCustomerPrice: () => change(item.id, agreed(item, item.customerCents), { added: trip.length ? item.id : null }),
    changePrice: () => view({ open: item.id, editing: true }),
    // Kortista paneeliin.
    enlarge: () => view({ front: item.id }),
    skip: () => {
      const rest = all.filter(({ id }) => id !== item.id)
      if (rest.length) view({ gigs: rest })
      else finish()
    },
  })
  const actions = actionsFor(target)
  return {
    stage,
    offers,
    gig,
    other,
    apart,
    otherActions: actionsFor(other),
    extra,
    added,
    trip,
    stops,
    promisedAt,
    now,
    position,
    // Esimerkissä pallo ajaa itse, jotta ajonäkymän voi katsoa paikallaan.
    demo: true,
    select: (item) => view({ open: item.id }),
    back: () => view(),
    ...actions,
    arrive: () => change(stops[0].gig.id, { status: 'atRestaurant' }, { at: stops[0].point }),
    pickUp: () => {
      // Ruoka on mukana: matkalle ei enää lisätä uutta, joten avoin tarjous peruuntuu.
      const { id } = stops[0].gig
      setState((s) => patch({ ...s, gigs: s.gigs.filter(isAgreed) }, id, { status: 'toCustomer' }, CLOSED))
    },
    // Viimeisen toimituksen jälkeen palataan heti etusivulle.
    deliver: () => (stops.length > 1 ? change(stops[0].gig.id, { status: 'delivered' }, { at: stops[0].point }) : finish()),
  }
}
