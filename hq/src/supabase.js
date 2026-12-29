import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Oma storageKey, jotta HQ:n kirjautuminen ei sekoitu asiakkaiden sivuun.
export const supabase = url && key ? createClient(url, key, { auth: { storageKey: 'bidrop-hq', detectSessionInUrl: false } }) : null
