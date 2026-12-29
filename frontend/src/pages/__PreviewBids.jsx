/* TEMPORARY PREVIEW FILE - not part of the app, not linked from anywhere, safe to delete.
   Kuljettajan valinta ilman oikeaa tilausta: sama näkymä kuin kassan jälkeen,
   keksityt tarjoukset tulevat yksi kerrallaan. ?pay=1 näyttää ensin maksun. */
import { useEffect, useState } from 'react'
import { CourierOffersView } from '../components/CourierOffers.jsx'
import PaySuccessOverlay from '../components/PaySuccessOverlay.jsx'
import { DELIVERY_BID } from '../lib/deliveryTime.js'
import { MCDONALDS_DEMO_MENU } from '../lib/demoRestaurants.js'

const [, , burger, meal] = MCDONALDS_DEMO_MENU
const DETAILS = {
  order_number: '0064',
  delivery_address: 'Metsurintie 27, 70150 Kuopio',
  delivery_notes: 'Jätä ovelle - Ovikoodi 1234',
  restaurants: { name: "McDonald's Kuopio Tehdaskatu" },
  order_items: [
    { id: 1, name: meal.name, image_url: meal.image_url, quantity: 1, unit_price_cents: 1495, selected_options: [{ name: 'Ylimääräinen pihvi' }, { name: 'Pekonia' }, { name: 'Ei sipulia' }] },
    { id: 2, name: burger.name, image_url: burger.image_url, quantity: 2, unit_price_cents: 995 },
  ],
  service_fee_cents: 99,
  total_cents: 3584,
}
const BIDS = [
  { id: 'b', courier_name: 'Sara', vehicle: 'ebike', price_cents: 350, distance_km: 0.8, courier_rating: 4.9, courier_review_count: 23 },
  { id: 'a', courier_name: 'Matti', vehicle: 'car', price_cents: 290, distance_km: 1.2, courier_rating: 4.7, courier_review_count: 8 },
  { id: 'c', courier_name: 'Joel', vehicle: 'car', price_cents: 490, distance_km: 2.1, courier_rating: null, courier_review_count: 0 },
]
const DAY = 86_400_000
const PROFILES = {
  a: { rating: 4.7, review_count: 8, deliveries: 41, distribution: { 5: 6, 4: 2 }, reviews: [{ stars: 5, comment: 'Nopea ja ruoka oli vielä kuumaa.', created_at: new Date(Date.now() - DAY).toISOString() }] },
  b: { rating: 4.9, review_count: 23, deliveries: 112, distribution: { 5: 21, 4: 2 }, reviews: [{ stars: 5, comment: 'Kaikki meni hyvin.', created_at: new Date(Date.now() - 3 * DAY).toISOString() }, { stars: 4, comment: 'Löysi perille heti.', created_at: new Date(Date.now() - 12 * DAY).toISOString() }] },
  c: { rating: null, review_count: 0, deliveries: 2, reviews: [] },
}

export default function PreviewBids() {
  const [count, setCount] = useState(0)
  const [paid, setPaid] = useState(() => new URLSearchParams(window.location.search).has('pay'))
  const [order, setOrder] = useState(() => ({ status: 'awaiting_courier', bidding_expires_at: new Date(Date.now() + DELIVERY_BID.biddingMinutes * 60_000).toISOString(), customer_offer_cents: null }))
  const [accepted, setAccepted] = useState(null)
  useEffect(() => {
    if (count >= BIDS.length) return undefined
    const timer = setTimeout(() => setCount((n) => n + 1), 2500)
    return () => clearTimeout(timer)
  }, [count])
  useEffect(() => {
    const timer = setTimeout(() => setPaid(false), 1900)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="offers-page">
      {paid && <PaySuccessOverlay phase="done" method="visa" amountCents={DETAILS.total_cents} />}
      <CourierOffersView
        order={order}
        offeredBids={BIDS.slice(0, count).sort((a, b) => a.price_cents - b.price_cents)}
        acceptedBid={accepted}
        loaded
        details={DETAILS}
        doneAction={<a href="/ravintolat" className="offers__cta">Etusivulle</a>}
        onClose={() => window.location.assign('/ravintolat')}
        onAccept={async (id) => {
          const bid = BIDS.find((b) => b.id === id)
          setAccepted(bid)
          setOrder((o) => ({ ...o, status: 'pending', delivery_price_cents: bid.price_cents }))
        }}
        onOffer={async (cents) => {
          await new Promise((resolve) => setTimeout(resolve, 700))
          setOrder((o) => ({ ...o, customer_offer_cents: cents }))
        }}
        loadProfile={async (id) => PROFILES[id]}
      />
    </div>
  )
}
