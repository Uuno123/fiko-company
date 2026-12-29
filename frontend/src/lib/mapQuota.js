import { supabase } from './supabaseClient.js'

// Lupa Mapbox-kartalle (käyttäjä 29.12.2026: lasku ei saa olla mahdollinen).
// Jokainen kartta kuluttaa Mapboxin kuukausirajaa, joten lupa kysytään
// tietokannasta (take_map_load, 0077). Jos raja on täynnä, vastaus viipyy tai
// tulee mikä tahansa virhe, käytetään ilmaista OpenFreeMap-karttaa.
const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN ?? ''
const TIMEOUT_MS = 2500
// Kiellon tai virheen jälkeen kysytään uudelleen vasta tämän ajan kuluttua. Ei koko
// käynnin ajaksi: muuten yksi hetken katko jättäisi vanhan kartan päälle.
const RETRY_MS = 60_000

// Vain julkinen avain (pk.) saa mennä selaimeen.
export const mapboxToken = TOKEN.startsWith('pk.') ? TOKEN : null

let blockedUntil = 0

export const isMapboxBlocked = () => !mapboxToken || !supabase || Date.now() < blockedUntil

export function blockMapbox() {
  blockedUntil = Date.now() + RETRY_MS
}

export async function takeMapLoad() {
  if (isMapboxBlocked()) return false
  try {
    const { data, error } = await supabase.rpc('take_map_load').abortSignal(AbortSignal.timeout(TIMEOUT_MS))
    if (!error && data === true) return true
  } catch {
    // Sama kuin kielto.
  }
  blockMapbox()
  return false
}
