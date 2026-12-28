import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

// Kirjautunut kuljettaja ja online-tila koko sovellukselle.
// status: 'loading' | 'signed-out' | 'not-courier' | 'error' | 'ready'.
// Kuljettajalla on sama tili kuin verkkosivulla ja lisäksi rivi couriers-taulussa.
const SessionContext = createContext(null)
const CHECK_MS = 5000

export function SessionProvider({ children }) {
  const [userId, setUserId] = useState(undefined) // undefined = tallennettua istuntoa luetaan
  const [loaded, setLoaded] = useState(null) // { userId, courier, error }
  const [attempt, setAttempt] = useState(0)
  // Vain sovelluksen sisällä, kunnes keikkojen vastaanotto on tehty: palvelin
  // ei saa jakaa tilauksia kuljettajalle, joka ei voi vielä vastata niihin.
  const [online, setOnlineState] = useState(false)
  // Ajastettu lopetus (käyttäjä 28.12.2026): tähän aikaan ajo loppuu itsestään.
  // Poistuu myös, kun kuljettaja lopettaa itse.
  const [offlineAt, setOfflineAt] = useState(null)
  const setOnline = (next) => {
    setOnlineState(next)
    if (!next) setOfflineAt(null)
  }

  // Tarkistus pienin välein: pitkä ajastin ei kulje, kun puhelin on lukittu.
  useEffect(() => {
    if (!offlineAt) return undefined
    const timer = setInterval(() => {
      if (Date.now() < offlineAt) return
      setOnlineState(false)
      setOfflineAt(null)
    }, CHECK_MS)
    return () => clearInterval(timer)
  }, [offlineAt])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    supabase
      .from('couriers')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => !cancelled && setLoaded({ userId, courier: data, error }))
    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  let status = 'loading'
  if (userId === null) status = 'signed-out'
  else if (loaded && loaded.userId === userId) status = loaded.error ? 'error' : loaded.courier ? 'ready' : 'not-courier'

  const value = {
    status,
    courier: status === 'ready' ? loaded.courier : null,
    online,
    setOnline,
    offlineAt,
    setOfflineAt,
    retry: () => {
      setLoaded(null)
      setAttempt((n) => n + 1)
    },
    signOut: () => {
      setOnline(false)
      return supabase.auth.signOut()
    },
  }
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  return useContext(SessionContext)
}
