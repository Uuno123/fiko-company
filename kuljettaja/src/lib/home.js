import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { startOfDay } from './dates'
import { exampleGigs, sumCents } from './earnings'
import { EXAMPLE_EARNINGS } from './exampleEarnings'
import { supabase } from './supabase'

export function formatEuro(cents) {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`
}

// Tänään toimitettujen keikkojen määrä ja palkkiot. null = ei vielä tiedossa.
export function useToday(courierId) {
  const [today, setToday] = useState(() => {
    if (!EXAMPLE_EARNINGS) return null
    const gigs = exampleGigs().filter((gig) => gig.deliveredAt >= startOfDay(new Date()))
    return { gigs: gigs.length, cents: sumCents(gigs) }
  })
  useFocusEffect(
    useCallback(() => {
      if (EXAMPLE_EARNINGS) return undefined
      let cancelled = false
      const midnight = new Date()
      midnight.setHours(0, 0, 0, 0)
      supabase
        .from('orders')
        .select('courier_fee_cents')
        .eq('courier_id', courierId)
        .eq('courier_status', 'delivered')
        .gte('delivered_at', midnight.toISOString())
        .then(({ data }) => {
          if (cancelled || !data) return
          setToday({ gigs: data.length, cents: data.reduce((sum, order) => sum + (order.courier_fee_cents ?? 0), 0) })
        })
      return () => {
        cancelled = true
      }
    }, [courierId]),
  )
  return today
}

const DEMAND_LABELS = { quiet: 'Hiljaista', normal: 'Tavallista', busy: 'Vilkasta', very_busy: 'Todella vilkasta' }
const DEMAND_REFRESH_MS = 60_000

const countText = (count, one, many) => `${count} ${count === 1 ? one : many}`

// Alueen kiire (migraatio 0047): tilaukset 30 minuutin ajalta ja kuljettajat
// samalla alueella. { label, detail } tai null.
export function useDemand(position) {
  const [demand, setDemand] = useState(null)
  const latest = useRef(position)
  useEffect(() => {
    latest.current = position
  }, [position])

  const located = Boolean(position)
  useEffect(() => {
    if (!located) return undefined
    let cancelled = false
    async function load() {
      const { lat, lng } = latest.current
      const { data } = await supabase.rpc('courier_area_demand', { p_lat: lat, p_lng: lng })
      if (cancelled || !DEMAND_LABELS[data?.level]) return
      setDemand({
        label: DEMAND_LABELS[data.level],
        detail: `${countText(data.orders_30min, 'tilaus', 'tilausta')} ja ${countText(data.couriers_online, 'kuljettaja', 'kuljettajaa')} lähellä`,
      })
    }
    load()
    const timer = setInterval(load, DEMAND_REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [located])

  return demand
}

// Ravintolat kartalle: [{ name, address, lat, lng }].
export function useRestaurants() {
  const [restaurants, setRestaurants] = useState([])
  useEffect(() => {
    let cancelled = false
    supabase
      .from('restaurants')
      .select('name, address, lat, lng')
      .not('lat', 'is', null)
      .not('lng', 'is', null)
      .limit(300)
      .then(({ data }) => !cancelled && data && setRestaurants(data.map((row) => ({ ...row, lat: Number(row.lat), lng: Number(row.lng) }))))
    return () => {
      cancelled = true
    }
  }, [])
  return restaurants
}
