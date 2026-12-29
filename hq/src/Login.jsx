import { useState } from 'react'
import Logo from './Logo.jsx'
import { connectPhone, errorText, signOut } from './login.js'
import { supabase } from './supabase.js'
import './Login.css'

const TITLES = { password: 'Kirjaudu sisään', phone: 'Yhdistä puhelin', code: 'Anna koodi', setup: 'Kirjautuminen ei ole vielä valmis', offline: 'Yhteys ei toimi' }

// Kirjautumisen vaihe (login.js: nextStep). onNext tarkistaa, mitä vielä puuttuu.
export default function Login({ step, message, factor, onNext, onDemo }) {
  const [phone, setPhone] = useState(null)
  const [error, setError] = useState(message)
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (failed) {
      setError(errorText(failed))
    } finally {
      setBusy(false)
    }
  }

  const must = ({ error: failed }) => {
    if (failed) throw failed
  }

  function signIn(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    run(async () => {
      must(await supabase.auth.signInWithPassword({ email: form.get('email').trim(), password: form.get('password') }))
      const next = await onNext()
      setError(next.message)
    })
  }

  const verify = (id, code) =>
    run(async () => {
      must(await supabase.auth.mfa.challengeAndVerify({ factorId: id, code }))
      await onNext()
    })

  const alert = error && (
    <p className="login__error" role="alert">
      {error}
    </p>
  )

  return (
    <main className="login">
      <div className="login__logo">
        <Logo />
        <span>HQ</span>
      </div>
      <h1>
        {TITLES[step]}
        <span className="page__dot">.</span>
      </h1>

      {step === 'password' && (
        <form onSubmit={signIn}>
          <label>
            Sähköposti
            <input name="email" type="email" autoComplete="username" required autoFocus />
          </label>
          <label>
            Salasana
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {alert}
          <button type="submit" className="button button--main" disabled={busy}>
            {busy ? 'Kirjaudutaan…' : 'Jatka'}
          </button>
        </form>
      )}

      {step === 'phone' && !phone && (
        <>
          <p>Lataa puhelimeen ilmainen koodisovellus, esimerkiksi Google Authenticator. HQ pyytää siitä koodin aina, kun kirjaudut.</p>
          {alert}
          <button type="button" className="button button--main" disabled={busy} onClick={() => run(async () => setPhone(await connectPhone()))}>
            Sovellus on ladattu
          </button>
        </>
      )}

      {step === 'phone' && phone && (
        <>
          <p>Skannaa kuva koodisovelluksella ja kirjoita sen näyttämä koodi.</p>
          <img src={phone.picture} alt="QR-koodi koodisovellukselle" width="200" height="200" />
          <details>
            <summary>En voi skannata</summary>
            <p>
              Kirjoita sovellukseen tämä avain: <code>{phone.secret}</code>
            </p>
          </details>
          <Code busy={busy} alert={alert} onCode={(code) => verify(phone.factor, code)} />
        </>
      )}

      {step === 'code' && (
        <>
          <p>Avaa puhelimen koodisovellus ja kirjoita Bidrop HQ:n koodi.</p>
          <Code busy={busy} alert={alert} onCode={(code) => verify(factor, code)} />
        </>
      )}

      {step === 'setup' && <p>Aja Supabasessa tiedosto 0078_hq_admins.sql ja päivitä sitten tämä sivu.</p>}

      {step === 'offline' && (
        <>
          <p>Tarkista nettiyhteys.</p>
          <button type="button" className="button button--main" disabled={busy} onClick={() => run(onNext)}>
            Yritä uudelleen
          </button>
        </>
      )}

      {['phone', 'code'].includes(step) && (
        <button
          type="button"
          className="login__other"
          onClick={() =>
            run(async () => {
              await signOut()
              await onNext()
            })
          }
        >
          Vaihda tunnusta
        </button>
      )}
      {onDemo && (
        <button type="button" className="login__other" onClick={onDemo}>
          Avaa esimerkit ilman kirjautumista
        </button>
      )}
    </main>
  )
}

function Code({ busy, alert, onCode }) {
  const [code, setCode] = useState('')
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onCode(code)
        setCode('')
      }}
    >
      <label>
        6-numeroinen koodi
        <input className="login__code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} />
      </label>
      {alert}
      <button type="submit" className="button button--main" disabled={busy || code.length < 6}>
        {busy ? 'Tarkistetaan…' : 'Avaa HQ'}
      </button>
    </form>
  )
}
