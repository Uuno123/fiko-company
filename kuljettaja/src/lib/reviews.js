import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { formatStars } from '../../../frontend/src/lib/score'
import { EXAMPLE_EARNINGS, EXAMPLE_RATING, exampleReviews } from './exampleEarnings'
import { supabase } from './supabase'

// Uusimmat arvostelut riittävät.
const LIMIT = 100

// Esimerkit vain kehitysversiossa ja vain, kunnes oikeita arvosteluja on.
export const isExample = (courier) => EXAMPLE_EARNINGS && !courier.rating_count

export const starsText = (count) => (count === 1 ? '1 tähti' : `${count} tähteä`)

// Asiakkaiden keskiarvo ("4,9") ja määrä (0062), null jos arvosteluja ei ole.
export function ratingOf(courier) {
  const { rating_sum: sum, rating_count: count } = isExample(courier) ? EXAMPLE_RATING : courier
  return count ? { average: formatStars(sum / count), count } : null
}

// Pieni määrä tarkasti, isompi alaspäin tasakymmeniin ja tuhannesta satoihin:
// 7 → "7", 124 → "120+", 1 260 → "1200+".
function roughCount(count) {
  if (count < 10) return String(count)
  const step = count < 1000 ? 10 : 100
  return `${Math.floor(count / step) * step}+`
}

// Lyhyesti valikkoon: "4,9 ★ (120+)", null jos arvosteluja ei ole.
export function shortRating(courier) {
  const rating = ratingOf(courier)
  return rating && `${rating.average} ★ (${roughCount(rating.count)})`
}

// "4,9 tähteä, 120 arvostelua"
export function ratingText(courier) {
  const rating = ratingOf(courier)
  if (!rating) return 'Ei vielä arvosteluja'
  return `${rating.average} tähteä, ${rating.count} ${rating.count === 1 ? 'arvostelu' : 'arvostelua'}`
}

// Arvostelijan nimi ("Maria K.") tulee funktiosta (0076). Jos sitä ei ole vielä
// ajettu Supabasessa, arvostelut haetaan taulusta ilman nimiä.
async function fetchReviews(courierId) {
  const named = await supabase.rpc('courier_own_reviews')
  if (named.error?.code !== 'PGRST202') return named
  return supabase
    .from('courier_reviews')
    .select('id, stars, comment, created_at')
    .eq('courier_id', courierId)
    .order('created_at', { ascending: false })
    .limit(LIMIT)
}

const toReview = (row) => ({ id: row.id, name: row.customer_name, stars: row.stars, comment: row.comment?.trim() ?? '', at: new Date(row.created_at) })

// Omat arvostelut, uusin ensin: { reviews: null | [], failed, reload }.
export function useReviews(courier) {
  const example = isExample(courier)
  const [state, setState] = useState(() => ({ reviews: example ? exampleReviews() : null, failed: false }))
  const [attempt, setAttempt] = useState(0)
  useFocusEffect(
    useCallback(() => {
      if (example) return undefined
      let cancelled = false
      fetchReviews(courier.id).then(({ data, error }) => {
        if (cancelled) return
        setState((current) => (error ? { ...current, failed: true } : { reviews: data.map(toReview), failed: false }))
      })
      return () => {
        cancelled = true
      }
      // attempt: "Yritä uudelleen" hakee uudestaan.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courier.id, example, attempt]),
  )
  const reload = () => {
    setState((current) => ({ ...current, failed: false }))
    setAttempt((n) => n + 1)
  }
  return { ...state, reload }
}
