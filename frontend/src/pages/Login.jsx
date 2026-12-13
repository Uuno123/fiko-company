import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import GoogleAuthButton from '../components/GoogleAuthButton.jsx'
import AppleAuthButton from '../components/AppleAuthButton.jsx'
import FacebookAuthButton from '../components/FacebookAuthButton.jsx'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { translateAuthError } from '../lib/authErrors.js'
import DelivoLogo from '../components/DelivoLogo.jsx'
import './AuthForm.css'

// Kirjautumisen sisältö. App.jsx (AppRoutes) näyttää sen puhelimella alhaalta
// liukuvassa paneelissa sen sivun päällä, jolta kirjautumaan lähdettiin, ja
// työpöydällä omana sivunaan. onDone(osoite) kirjautumisen jälkeen.
function Login({ onDone }) {
  const location = useLocation()
  const redirectTo = location.state?.from || '/ravintolat'

  const [mode, setMode] = useState('login') // 'login' | 'forgot'
  // Ensimmäisellä ruudulla kysytään vain sähköposti (kuten lopullisessa
  // varmistusviesti-kirjautumisessa tulee olemaan). Salasana on toisena askeleena,
  // koska varmistusviestiä ei ole vielä rakennettu - kun se tulee, se korvaa
  // pelkästään tämän 'password'-askeleen.
  const [step, setStep] = useState('email') // 'email' | 'password'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')

  function handleEmailContinue(e) {
    e.preventDefault()
    setErrorMessage('')
    setStep('password')
  }

  async function handleLogin(e) {
    e.preventDefault()
    setErrorMessage('')
    setStatus('submitting')

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })

    if (error) {
      setErrorMessage(translateAuthError(error))
      setStatus('idle')
      return
    }

    onDone(redirectTo)
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setErrorMessage('')
    setStatus('submitting')

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    if (error) {
      setErrorMessage(translateAuthError(error))
      setStatus('idle')
      return
    }

    setStatus('reset-sent')
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="auth-card">
        <h1 id="auth-title">Kirjautuminen ei ole käytössä</h1>
        <p className="auth-card__subtitle">
          Supabase-yhteyttä ei ole määritetty (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).
        </p>
      </div>
    )
  }

  return (
    <div className="auth-card">
      {mode === 'login' ? (
        <>
          <DelivoLogo className="auth-logo" />
          <h1 id="auth-title">Kirjaudu sisään</h1>

          <GoogleAuthButton returnTo={redirectTo} />
          <AppleAuthButton />
          <FacebookAuthButton />
          <p className="auth-divider">tai jatka sähköpostilla</p>

          {step === 'email' ? (
            <form className="auth-form" onSubmit={handleEmailContinue}>
              <div className="auth-field">
                <label htmlFor="email">Anna sähköpostiosoite</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="esimerkki@osoite.fi"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="auth-submit">
                Jatka
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleLogin}>
              {errorMessage && <p className="auth-error">{errorMessage}</p>}

              {/* Siistimpi salasanavaihe (käyttäjä 11.12.2026): sähköposti ilman
                  laatikkoa, pieni harmaa Vaihda ja unohtunut salasana oikealla. */}
              <p className="auth-step-email">
                <span className="auth-step-email__label">Kirjaudutaan tilillä</span>
                <span className="auth-step-email__value">{email}</span>
                <button
                  type="button"
                  className="auth-link-button auth-step-email__change"
                  onClick={() => {
                    setErrorMessage('')
                    setStatus('idle')
                    setStep('email')
                  }}
                >
                  Vaihda
                </button>
              </p>

              <div className="auth-field">
                <label htmlFor="password">Salasana</label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="auth-link-button auth-forgot"
                onClick={() => {
                  setErrorMessage('')
                  setStatus('idle')
                  setMode('forgot')
                }}
              >
                Unohditko salasanan?
              </button>

              <button type="submit" className="auth-submit" disabled={status === 'submitting'}>
                {status === 'submitting' ? 'Kirjaudutaan...' : 'Kirjaudu sisään'}
              </button>
            </form>
          )}

          <p className="auth-footer">
            Eikö sinulla ole vielä tiliä?{' '}
            <Link to="/register" replace state={{ ...location.state, from: redirectTo }}>
              Rekisteröidy
            </Link>
          </p>

          {/* Referenssikuvassa "tietosuojaseloste" on linkki, mutta sellaista sivua ei ole
                  vielä olemassa - rikkinäisen linkin sijaan teksti on toistaiseksi pelkkää tekstiä. */}
          <p className="auth-legal">
            Bidropin tietosuojaseloste sisältää tietoa henkilötietojen käsittelystä Bidropilla.
          </p>
        </>
      ) : (
        <>
          <h1 id="auth-title">Salasanan palautus</h1>
          <p className="auth-card__subtitle">Lähetämme sähköpostiisi linkin, jolla voit asettaa uuden salasanan.</p>

          {status === 'reset-sent' ? (
            <p className="auth-success">Lähetimme palautuslinkin osoitteeseen {email}, jos tili on olemassa.</p>
          ) : (
            <form className="auth-form" onSubmit={handleForgotPassword}>
              {errorMessage && <p className="auth-error">{errorMessage}</p>}

              <div className="auth-field">
                <label htmlFor="reset-email">Sähköposti</label>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="auth-submit" disabled={status === 'submitting'}>
                {status === 'submitting' ? 'Lähetetään...' : 'Lähetä palautuslinkki'}
              </button>
            </form>
          )}

          <p className="auth-footer">
            <button
              type="button"
              className="auth-link-button"
              onClick={() => {
                setErrorMessage('')
                setStatus('idle')
                setMode('login')
              }}
            >
              ← Takaisin kirjautumiseen
            </button>
          </p>
        </>
      )}
    </div>
  )
}

export default Login
