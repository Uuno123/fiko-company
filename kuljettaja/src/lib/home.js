import { useEffect, useRef, useState } from 'react'
import { bidInputText } from '../../../frontend/src/lib/deliveryTime'
import { EXAMPLE_DEMAND, EXAMPLE_EARNINGS } from './exampleEarnings'
import { supabase } from './supabase'

// "4,50 €", "5 733,49 €". Kaikki sovelluksen hinnat tehdään tällä.
export function formatEuro(cents) {
  return `${bidInputText(cents).replace(/\B(?=(\d{3})+,)/g, '\u00a0')}\u00a0€`
}

const DEMAND_LABELS = { quiet: 'rauhallista', normal: 'tavallista', busy: 'vilkasta', very_busy: 'todella vilkasta' }
const DEMAND_REFRESH_MS = 60_000

const countText = (count, one, many) => `${count} ${count === 1 ? one : many}`

// Nollia ei näytetä (28.12.2026): "0 tilausta" on syy sulkea sovellus. Kun
// tilauksia on kertynyt, tähän voi hakea alueen yleensä vilkkaat ajat.
function demandDetail({ orders_30min: orders, waiting }) {
  if (waiting > 0) return `${countText(waiting, 'tilaus', 'tilausta')} odottaa kuljettajaa`
  return orders ? `${countText(orders, 'uusi tilaus', 'uutta tilausta')} lähellä` : null
}

const toDemand = (data) => ['Alueella ' + DEMAND_LABELS[data.level], demandDetail(data)].filter(Boolean).join(', ')

// Alueen kiire (migraatio 0047): tilaukset 30 minuutin ajalta. "Alueella vilkasta, 4 uutta tilausta lähellä" tai null.
export function useDemand(position) {
  const [demand, setDemand] = useState(() => (EXAMPLE_EARNINGS ? toDemand(EXAMPLE_DEMAND) : null))
  const latest = useRef(position)
  useEffect(() => {
    latest.current = position
  }, [position])

  const located = Boolean(position)
  useEffect(() => {
    if (!located || EXAMPLE_EARNINGS) return undefined
    let cancelled = false
    async function load() {
      const { lat, lng } = latest.current
      const { data } = await supabase.rpc('courier_area_demand', { p_lat: lat, p_lng: lng })
      if (cancelled || !DEMAND_LABELS[data?.level]) return
      setDemand(toDemand(data))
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
