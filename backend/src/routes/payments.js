import { Router } from 'express'
import { stripe } from '../stripeClient.js'
import { createClient } from '@supabase/supabase-js'
import { supabase, supabaseAdmin, isSupabaseConfigured } from '../supabaseClient.js'
import { dealPriceCents } from '../lib/dailyDeals.js'

const router = Router()

// Sama arvo kuin frontendin lib/delivery.js SERVICE_FEE_CENTS.
const SERVICE_FEE_CENTS = 99
// Premium-kuljetus (8.12.2026): kiinteä lisämaksu, joka menee kuljettajalle.
// Sama arvo kuin frontendin lib/delivery.js PREMIUM_FEE_CENTS.
const PREMIUM_FEE_CENTS = 199
const MIN_CHARGE_CENTS = 50 // Stripe EUR-minimi
// Kuljetushinnasta sovitaan kuljettajan kanssa tilauksen jälkeen (migraatio 0058),
// joten kortilta varataan suurin mahdollinen hinta. Veloitus tehdään vasta kun
// ravintola hyväksyy (settlement.js), ja vain ruoka + sovittu kuljetushinta.
// Sama raja kuin dispatch_settings.bid_max_cents ja frontendin DELIVERY_BID.
export const MAX_DELIVERY_PRICE_CENTS = 799

// Pidettävä samassa muodossa kuin frontend/src/pages/Cart.jsx:n PROMO_CODES - jos toista
// muutetaan, muuta toinenkin, muuten näytetty ja veloitettu summa voivat erota.
const PROMO_CODES = {
  BIDROP10: { type: 'percent', value: 10 },
  // 40 % ensimmäisestä tilauksesta, enintään 10 € (käyttäjän päätös 4.11.2026,
  // aiemmin 3 €). firstOrderOnly: vain kirjautuneelle, jolla ei ole aiempaa
  // tilausta (peruttuja ei lasketa).
  TERVETULOA: { type: 'percent', value: 40, maxDiscountCents: 1000, firstOrderOnly: true },
  SUURTILAUS: { type: 'percent', value: 30, maxDiscountCents: 700, minSubtotalCents: 5000 },
  NOUTO15: { type: 'percent', value: 15, maxDiscountCents: 500, pickupOnly: true },
}

// Onko kirjautuneella asiakkaalla jo tilaus (muu kuin peruttu)? Token tulee
// Authorization-otsikosta (frontendin lib/api.js). Ilman tokenia tai jos
// tarkistus epäonnistuu, vastaus on "on jo tilannut", jolloin koodia ei anneta.
async function hasPreviousOrder(req) {
  const token = (req.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return true
  const { data: userData, error: userError } = await supabase.auth.getUser(token)
  const userId = userData?.user?.id
  if (userError || !userId) return true
  // Palvelimen avaimella, jos se on; muuten asiakkaan omilla oikeuksilla (RLS).
  const client =
    supabaseAdmin ??
    createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
  const { count, error } = await client
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', userId)
    .neq('status', 'cancelled')
  if (error) return true
  return (count ?? 0) > 0
}

router.post('/create-intent', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Maksujen käsittely ei ole käytössä (STRIPE_SECRET_KEY puuttuu).' })
  }
  if (!isSupabaseConfigured) {
    return res.status(503).json({ error: 'Tilausten käsittely vaatii Supabase-yhteyden.' })
  }

  const { restaurantId, deliveryMethod, promoCode, lines, premium } = req.body ?? {}

  if (!restaurantId || !Array.isArray(lines) || lines.length === 0) {
    return res.status(400).json({ error: 'Virheellinen tilaus.' })
  }
  if (deliveryMethod !== 'delivery' && deliveryMethod !== 'pickup') {
    return res.status(400).json({ error: 'Virheellinen toimitustapa.' })
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from('restaurants')
    .select('id, is_open, menu_items(id, price_cents, is_available, menu_item_option_groups(menu_item_options(id, price_delta_cents)))')
    .eq('id', restaurantId)
    .maybeSingle()

  if (restaurantError || !restaurant) {
    return res.status(404).json({ error: 'Ravintolaa ei löytynyt.' })
  }
  if (restaurant.is_open === false) {
    return res.status(409).json({ error: 'Ravintola on juuri nyt kiinni.' })
  }

  const menuItemsById = new Map(restaurant.menu_items.map((item) => [item.id, item]))
  const optionPriceById = new Map()
  for (const item of restaurant.menu_items) {
    for (const group of item.menu_item_option_groups ?? []) {
      for (const option of group.menu_item_options ?? []) {
        optionPriceById.set(option.id, option.price_delta_cents)
      }
    }
  }

  let subtotalCents = 0
  for (const line of lines) {
    const menuItem = menuItemsById.get(line?.menuItemId)
    const quantity = Number(line?.quantity)
    if (!menuItem || menuItem.is_available === false || !Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: 'Tilaus sisältää tuotteen, joka ei ole saatavilla.' })
    }
    const optionDeltas = Array.isArray(line.optionIds)
      ? line.optionIds.map((id) => optionPriceById.get(id) ?? 0)
      : []
    // Päivän tarjous alentaa tuotteen perushintaa (lib/dailyDeals.js, sama sääntö kuin frontendissä).
    const unitPriceCents = dealPriceCents(menuItem) + optionDeltas.reduce((sum, delta) => sum + delta, 0)
    subtotalCents += unitPriceCents * quantity
  }

  const maxDeliveryCents = deliveryMethod === 'delivery' ? MAX_DELIVERY_PRICE_CENTS : 0
  // Noudossa ei ole palvelumaksua.
  const serviceFeeCents = deliveryMethod === 'pickup' ? 0 : SERVICE_FEE_CENTS

  let discountCents = 0
  let appliedPromoCode = null
  const promo = promoCode ? PROMO_CODES[String(promoCode).toUpperCase()] : null
  // Ensimmäisen tilauksen koodi: selkeä virhe eikä hiljaa ilman alennusta, jotta
  // asiakas ei maksa eri summaa kuin kassa näytti.
  if (promo?.firstOrderOnly && (await hasPreviousOrder(req))) {
    return res.status(409).json({ error: 'Koodi TERVETULOA käy vain ensimmäiseen tilaukseen.' })
  }
  // minSubtotalCents täyttymättä -> koodia ei sovelleta, ei virhettä: tilaus
  // syntyy silti, vain ilman alennusta. Frontend on jo estänyt tämän UI:ssa,
  // mutta backend on se joka oikeasti veloittaa, joten se ei luota frontiin.
  // pickupOnly-koodi (NOUTO15) ei alenna kotiinkuljetusta.
  if (
    promo &&
    (!promo.minSubtotalCents || subtotalCents >= promo.minSubtotalCents) &&
    (!promo.pickupOnly || deliveryMethod === 'pickup')
  ) {
    appliedPromoCode = String(promoCode).toUpperCase()
    discountCents = promo.type === 'percent' ? Math.round((subtotalCents * promo.value) / 100) : promo.value
    if (promo.maxDiscountCents) discountCents = Math.min(discountCents, promo.maxDiscountCents)
    discountCents = Math.min(discountCents, subtotalCents)
  }

  // Ruoka + palvelumaksu - alennus. Kuljetus tulee tähän vasta sovittuna.
  const foodCents = Math.max(MIN_CHARGE_CENTS, subtotalCents + serviceFeeCents - discountCents)
  const premiumFeeCents = deliveryMethod === 'delivery' && premium === true ? PREMIUM_FEE_CENTS : 0
  const authorizedCents = foodCents + maxDeliveryCents + premiumFeeCents

  try {
    const intent = await stripe.paymentIntents.create({
      amount: authorizedCents,
      currency: 'eur',
      // Kortilta vain varataan summa. Veloitus (osa varauksesta) tai varauksen
      // vapautus tehdään, kun ravintola hyväksyy tai tilaus peruuntuu.
      capture_method: 'manual',
      // Vain kortti - muut Stripen automaattiset maksutavat (Bancontact, EPS, Klarna...)
      // vaativat uudelleenohjauksen (return_url), jota frontend ei tällä hetkellä käsittele.
      payment_method_types: ['card'],
      metadata: {
        restaurantId,
        deliveryMethod,
        promoCode: appliedPromoCode ?? '',
        // Palvelimen laskema ruokaosuus: veloitus ei luota asiakkaan tallentamiin summiin.
        foodCents: String(foodCents),
        maxDeliveryCents: String(maxDeliveryCents),
        premiumFeeCents: String(premiumFeeCents),
      },
    })

    res.json({
      clientSecret: intent.client_secret,
      paymentIntentId: intent.id,
      subtotalCents,
      deliveryFeeCents: 0,
      serviceFeeCents,
      discountCents,
      totalCents: foodCents,
      maxDeliveryCents,
      premiumFeeCents,
      authorizedCents,
      promoCode: appliedPromoCode,
    })
  } catch (err) {
    console.error('[delivo-backend] Stripe PaymentIntentin luonti epäonnistui:', err.message)
    res.status(502).json({ error: 'Maksun aloitus epäonnistui. Yritä uudelleen.' })
  }
})

export default router
