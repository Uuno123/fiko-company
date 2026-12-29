import { useCallback, useEffect, useState } from 'react'
import Login from './Login.jsx'
import { nextStep, signOut } from './login.js'
import { supabase } from './supabase.js'

// Vain omalla koneella: HQ:ta voi katsella esimerkkitiedoilla ilman kirjautumista.
// Julkaistussa versiossa tätä ei ole.
const DEMO = 'hq-demo'
const canDemo = import.meta.env.DEV

// HQ aukeaa vasta, kun kirjautuminen on kokonaan valmis. children(kirjaudu ulos).
export default function Gate({ children }) {
  const [state, setState] = useState(() => ({ step: canDemo && sessionStorage.getItem(DEMO) ? 'in' : 'loading' }))
  const check = useCallback(async () => {
    const next = await nextStep().catch(() => ({ step: 'offline' }))
    setState(next)
    return next
  }, [])

  useEffect(() => {
    if (canDemo && sessionStorage.getItem(DEMO)) return undefined
    check()
    // Uloskirjautuminen toisessa välilehdessä tai vanhentunut kirjautuminen sulkee HQ:n täälläkin.
    const listener = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setState((now) => (now.step === 'in' ? { step: 'password' } : now))
    })
    return () => listener?.data.subscription.unsubscribe()
  }, [check])

  if (state.step === 'loading') return null
  if (state.step === 'in')
    return children(async () => {
      if (canDemo) sessionStorage.removeItem(DEMO)
      await signOut()
      setState({ step: 'password' })
    })
  return (
    <Login
      key={state.step}
      {...state}
      onNext={check}
      onDemo={
        canDemo
          ? () => {
              sessionStorage.setItem(DEMO, '1')
              setState({ step: 'in' })
            }
          : undefined
      }
    />
  )
}
