import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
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
// Kirjautuminen ja rekisteröityminen alkavat tältä samalta sivulta (käyttäjä
// 25.12.2026): sähköpostin jälkeen annetaan salasana tai luodaan tili samalla
// osoitteella (Register.jsx lähettää koodin). Sitä, onko osoitteella tili, ei
// kerrota, jottei sivulta voi urkkia asiakkaita. onCreate: vain esikatselu.
function Login({ onDone, onCreate }) {
  const location = useLocation()
  const navigate = useNavigate()
  const redirectTo = location.state?.from || '/ravintolat'

  const [mode, setMode] = useState('login') // 'login' | 'forgot'
  // Ensimmäisellä ruudulla kysytään vain sähköposti (kuten lopullisessa
  // varmistusviesti-kirjautumisessa tulee olemaan). Salasana on toisena askeleena,
  // koska varmistusviestiä ei ole vielä rakennettu - kun se tulee, se korvaa
  // pelkästään tämän 'password'-askeleen.
  const [step, setStep] = useState('email') // 'email' | 'password'
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // Jatka-nappi tulee näkyviin vasta, kun sähköposti on kirjoitettu kokonaan
  // (käyttäjä 22.12.2026).
  const emailComplete = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')

  function handleEmailContinue(e) {
    e.preventDefault()
    setErrorMessage('')
    setStep('password')
  }

  function createAccount() {
    if (onCreate) onCreate()
    else navigate('/register', { replace: true, state: { ...location.state, from: redirectTo, email: email.trim() } })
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
          {step === 'email' ? (
            <>
              <DelivoLogo className="auth-logo" />
              <h1 id="auth-title">Luo tili tai kirjaudu sisään</h1>
              <GoogleAuthButton returnTo={redirectTo} />
              <AppleAuthButton />
              <FacebookAuthButton />
              <p className="auth-divider">tai jatka sähköpostilla</p>
            </>
          ) : (
            // Salasanavaihe uusiksi (käyttäjä 22.12.2026): otsikko ja sähköposti
            // harmaana Vaihda-linkillä, ei somenappeja, viivoja eikä laatikoita.
            <div className="auth-pw-head">
              <h1 id="auth-title">Kirjaudu tai luo tili</h1>
              {/* Tili näkyy tuttuna tilirivinä (kuten Googlen kirjautumisessa):
                  käyttäjä näkee heti, millä tilillä on kirjautumassa. */}
              <p className="auth-pw-head__email">
                <span className="auth-pw-head__avatar" aria-hidden="true">
                  {email.trim().charAt(0).toUpperCase()}
                </span>
                <span className="auth-pw-head__address">{email}</span>
                <button
                  type="button"
                  className="auth-pw-head__change"
                  onClick={() => {
                    setErrorMessage('')
                    setStatus('idle')
                    setPassword('')
                    setStep('email')
                  }}
                >
                  Vaihda
                </button>
              </p>
            </div>
          )}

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

              {emailComplete && (
                <button type="submit" className="auth-submit auth-submit--reveal">
                  Jatka
                </button>
              )}
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleLogin}>
              {errorMessage && <p className="auth-error">{errorMessage}</p>}


              <div className="auth-field">
                <label htmlFor="password">Salasana</label>
                <div className="auth-pw-input">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="auth-pw-input__toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Piilota salasana' : 'Näytä salasana'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
                </div>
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

              {password && (
                <button type="submit" className="auth-submit auth-submit--reveal" disabled={status === 'submitting'}>
                  {status === 'submitting' ? 'Kirjaudutaan...' : 'Kirjaudu sisään'}
                </button>
              )}

              <p className="auth-divider">tai jos olet uusi</p>
              <button type="button" className="auth-create" onClick={createAccount}>
                Luo tili
              </button>
            </form>
          )}


          {/* Referenssikuvassa "tietosuojaseloste" on linkki, mutta sellaista sivua ei ole
                  vielä olemassa - rikkinäisen linkin sijaan teksti on toistaiseksi pelkkää tekstiä. */}
          {step === 'email' && <p className="auth-legal">
            Bidropin <strong>tietosuojaseloste</strong> sisältää tietoa henkilötietojen käsittelystä Bidropilla.
          </p>}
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
