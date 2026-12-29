import { supabase } from './supabase.js'

// Mitä kirjautumisesta puuttuu:
//   password = sähköposti ja salasana, phone = koodisovellusta ei ole yhdistetty,
//   code = koodi puuttuu, in = valmis, setup = tietokantaa ei ole valmisteltu (0078),
//   offline = yhteys ei toimi
// Tämä päättää vain, mikä sivu näytetään. Tiedot suojaa tietokannan is_hq_admin().
export async function nextStep() {
  if (!supabase) return { step: 'setup' }
  const { data: local } = await supabase.auth.getSession()
  if (!local.session) return { step: 'password' }

  const { data, error } = await supabase.auth.getUser()
  if (error) {
    if (!error.status || error.status >= 500) return { step: 'offline' }
    await signOut()
    return { step: 'password' }
  }

  const { data: admin, error: failed } = await supabase.from('hq_admins').select('user_id').eq('user_id', data.user.id).maybeSingle()
  if (failed) return { step: ['PGRST205', '42P01'].includes(failed.code) ? 'setup' : 'offline' }
  if (!admin) {
    await signOut()
    return { step: 'password', message: 'Tällä tunnuksella ei pääse HQ:hon.' }
  }

  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (level?.currentLevel === 'aal2') return { step: 'in' }
  const factor = data.user.factors?.find((item) => item.factor_type === 'totp' && item.status === 'verified')
  return factor ? { step: 'code', factor: factor.id } : { step: 'phone' }
}

// Vain tämä selain, muut laitteet pysyvät kirjautuneina.
export const signOut = () => supabase?.auth.signOut({ scope: 'local' })

// Uusi koodisovellus: { factor, picture, secret }. Kesken jääneet yritykset poistetaan ensin.
export async function connectPhone() {
  const { data: list, error: failed } = await supabase.auth.mfa.listFactors()
  if (failed) throw failed
  for (const item of list.all.filter((one) => one.factor_type === 'totp' && one.status === 'unverified')) await supabase.auth.mfa.unenroll({ factorId: item.id })
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Puhelin', issuer: 'Bidrop HQ' })
  if (error) throw error
  return { factor: data.id, picture: data.totp.qr_code, secret: data.totp.secret }
}

export function errorText(error) {
  if (error.code === 'invalid_credentials') return 'Sähköposti tai salasana on väärin.'
  if (['mfa_verification_failed', 'mfa_challenge_expired'].includes(error.code)) return 'Koodi on väärä tai vanhentunut. Kokeile uutta koodia.'
  if (error.status === 429) return 'Liian monta yritystä. Odota hetki ja yritä uudelleen.'
  if (!error.status || error.status >= 500) return 'Yhteys ei toimi. Yritä hetken päästä uudelleen.'
  return 'Kirjautuminen ei onnistunut. Yritä uudelleen.'
}
