import { supabase } from './supabaseClient.js'

// Kesken oleva tilaus: kuljetushinnasta sovitaan, ravintolan tila tai kuljettajan
// toimitus vielä kesken (ravintola voi merkitä tilauksen luovutetuksi ennen kuin
// kuljettaja on perillä).
export const IN_PROGRESS_FILTER =
  'status.in.(awaiting_courier,pending,confirmed,preparing,ready),courier_status.in.(assigned,at_restaurant,picked_up)'

export const SAME_RESTAURANT_ERROR =
  'Sinulla on jo käynnissä tilaus tästä ravintolasta. Voit tilata uudelleen, kun se on valmis.'

// Yksi käynnissä oleva tilaus per ravintola (käyttäjän pyyntö 12.12.2026).
// Tarkistetaan kassalla ennen maksua; tietokanta estää saman myös itse.
export async function hasActiveOrderAt(customerId, restaurantId) {
  if (!supabase || !customerId || !restaurantId) return false
  const { count, error } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('customer_id', customerId)
    .eq('restaurant_id', restaurantId)
    .or(IN_PROGRESS_FILTER)
  if (error) return false
  return (count ?? 0) > 0
}
