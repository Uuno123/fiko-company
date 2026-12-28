import { useEffect, useMemo, useState } from 'react'
import { Vibration } from 'react-native'
import { clampBidCents } from '../../../frontend/src/lib/deliveryTime'
import { exampleGigs, exampleOnTheWay } from './exampleGigs'
import { useNow } from './now'
import { driveOrder, planDrive, planTogether, planTrip, prepMinutes, remainingOrder } from './trip'

// ESIMERKKI (27.12.2026): keikan koko kulku ilman palvelinta. Vaiheet vastaavat
// tietokantaa (0043, 0044, 0058), joten oikeat keikat kytketään tähän tiedostoon.
// Keikan status:
//   'new'           kuljettaja miettii hintaa
//   'sent'          tarjous lähetetty, asiakas valitsee
//   'counter'       asiakas tarjosi omaa hintaansa
//   'toRestaurant'  hinnasta sovittu: hae ruoka (assigned)
//   'atRestaurant'  ravintolassa: noutokoodi (at_restaurant)
//   'toCustomer'    ruoka mukana (picked_up)
//   'delivered'
// Ensimmäinen keikka, johon kuljettaja tarjoaa, määrää matkan (käyttäjän päätös
// 27.12.2026): sen jälkeen näkyvät vain samalle matkalle sopivat, ja keikkoja
// voi olla enintään MAX_GIGS. Jos tarjous peruuntuu, muut tulevat takaisin.
// HUOM: palvelin sallii vielä vain yhden tarjouksen ja yhden keikan kerrallaan
// (bid_pending_elsewhere, courier_busy).
//
// Uusia tilauksia tulee yksi kerrallaan. Kun kuljettaja hakee ruokaa, hänelle
// tarjotaan vielä toinen, jos se on samalla matkalla (käyttäjän pyyntö
// 27.12.2026). Se näkyy pienenä korttina ajon päällä (ExtraCard).
const OFFERS_AT_ONCE = 1
const MAX_GIGS = 2
const ARRIVES_MS = 4000
const AGAIN_MS = 10_000
const ANSWER_MS = 3500
// Jos matkalle sopii toinenkin keikka, siihen ehtii tarjota ennen vastausta.
const ANSWER_SLOW_MS = 10_000
const ON_THE_WAY_MS = 7000
// Kortti häviää itsestään, jos kuljettaja ei tee mitään.
const EXTRA_SHOWN_MS = 30_000
const ADDED_SHOWN_MS = 5000
const BUZZ = [0, 250, 150, 250]

const DRIVING = ['toRestaurant', 'atRestaurant', 'toCustomer', 'delivered']
const isAgreed = (gig) => DRIVING.includes(gig.status)
// Hinnasta sovittu: ruoan valmistus alkaa ja kuljettaja lähtee heti hakemaan.
const agreed = (gig, cents) => ({ status: 'toRestaurant', bidCents: cents, readyAt: Date.now() + prepMinutes(gig) * 60_000 })
const patch = (state, id, next, values) =>
  state && { ...state, ...values, gigs: state.gigs.map((item) => (item.id === id ? { ...item, ...next } : item)) }
const CLOSED = { open: null, editing: false }
const isBid = (gig) => gig.status === 'sent' || gig.status === 'counter'

export function useGig({ online, position: phonePosition, restaurants, vehicle }) {
  // open: avattu keikka, editing: hinnan kirjoitus janan tai asiakkaan tarjouksen jälkeen,
  // at: esimerkissä puhelin ei liiku, joten sijainti siirtyy pysähdykseltä toiselle
  const [state, setState] = useState(null) // { gigs, open, editing, at, extraSent, added }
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
        setState({ gigs: exampleGigs(restaurants, { position, vehicle, now: Date.now() }, OFFERS_AT_ONCE), open: null, editing: false, at: null, extraSent: false, added: null })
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
    .filter((item) => !chosen || item.status !== 'new' || item.together)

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

  const unanswered = trip.length && offers[0]?.status === 'new' && !state.open ? offers[0].id : null
  useEffect(() => {
    if (!unanswered) return undefined
    const timer = setTimeout(() => setState((s) => s && { ...s, gigs: s.gigs.filter((item) => item.id !== unanswered) }), EXTRA_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [unanswered])

  // Ajojärjestys lasketaan vain, kun matkalle tulee uusi keikka: se ei saa
  // vaihtua kesken ajon. Ajat päivittyvät koko ajan.
  const tripKey = trip.map((item) => item.id).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const order = useMemo(() => (trip.length ? planDrive(trip, ctx).order : []), [tripKey])
  const stops = driveOrder(remainingOrder(order, trip), trip, ctx).stops

  // Yksi keikka avautuu suoraan, useammasta valitaan listalta.
  const gig = offers.find((item) => item.id === state.open) ?? (!trip.length && offers.length === 1 ? offers[0] : null)
  // Ajon aikana napit koskevat matkalle tarjottua keikkaa, vaikka sitä ei ole avattu.
  const extra = trip.length ? (offers[0] ?? null) : null
  const target = gig ?? extra
  let stage = null
  // 'fits': samalle matkalle sopivasta näytetään ensin jana, sitten hinta.
  if (gig) stage = state.editing ? 'new' : gig.together ? 'fits' : gig.status
  else if (trip.length) stage = stops.length ? 'drive' : 'done'
  else if (offers.length) stage = 'list'

  return {
    stage,
    offers,
    gig,
    extra,
    added,
    trip,
    stops,
    now,
    position,
    // Esimerkissä pallo ajaa itse, jotta ajonäkymän voi katsoa paikallaan.
    demo: true,
    select: (item) => view({ open: item.id }),
    back: () => view(),
    placeBid: (cents) => {
      const others = all.filter((item) => item.id !== target.id && item.status === 'new')
      const room = !chosen && others.some((item) => planTogether(target, item, ctx))
      const at = Date.now()
      change(target.id, { status: 'sent', bidCents: cents, bidAt: target.bidAt ?? at, answerAt: at + (room ? ANSWER_SLOW_MS : ANSWER_MS) })
    },
    withdraw: () => change(target.id, { status: 'new', customerCents: null, bidAt: null }),
    acceptCustomerPrice: () => change(target.id, agreed(target, target.customerCents), { added: trip.length ? target.id : null }),
    changePrice: () => view({ open: target.id, editing: true }),
    skip: () => {
      const rest = all.filter((item) => item.id !== target.id)
      if (rest.length) view({ gigs: rest })
      else finish()
    },
    arrive: () => change(stops[0].gig.id, { status: 'atRestaurant' }, { at: stops[0].point }),
    // Palvelin tarkistaa koodin (courier_pick_up_order). Esimerkissä vain 0000 on väärä.
    pickUp: (code) => {
      if (code === '0000') return false
      // Ruoka on mukana: matkalle ei enää lisätä uutta, joten avoin tarjous peruuntuu.
      const { id } = stops[0].gig
      setState((s) => patch({ ...s, gigs: s.gigs.filter(isAgreed) }, id, { status: 'toCustomer' }, CLOSED))
      return true
    },
    deliver: () => change(stops[0].gig.id, { status: 'delivered' }, { at: stops[0].point }),
    finish,
  }
}
