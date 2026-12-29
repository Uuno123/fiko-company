import { useRef, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { translateAuthError } from '../../../frontend/src/lib/authErrors'
import BidropLogo from '../components/BidropLogo'
import Field from '../components/Field'
import { Button, TextButton, Title } from '../components/ui'
import { supabase } from '../lib/supabase'
import { colors, fonts, GUTTER } from '../theme'

// Salasana vaihdetaan verkkosivulla, sama linkki kuin sen omassa kirjautumisessa.
const RESET_URL = 'https://delivo1.onrender.com/reset-password'

export default function SignIn() {
  const insets = useSafeAreaInsets()
  const passwordRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')
  const ready = Boolean(email.trim() && password)

  // Onnistuessa session.js vaihtaa näkymän pääsivulle.
  async function submit() {
    if (!ready || busy) return
    setBusy(true)
    setError('')
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (failed) {
      setError(translateAuthError(failed))
      setBusy(false)
    }
  }

  async function forgot() {
    const address = email.trim()
    setSent('')
    if (!address) {
      setError('Kirjoita ensin sähköpostisi.')
      return
    }
    setError('')
    const { error: failed } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: RESET_URL })
    if (failed) setError(translateAuthError(failed))
    else setSent(`Jos osoitteella ${address} on tili, saat siihen linkin, jolla vaihdat salasanan.`)
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
      >
        <BidropLogo />
        <View style={styles.heading}>
          <Title>Kirjaudu kuljettajana</Title>
          <Text style={styles.text}>Käytä samaa tiliä kuin Bidropin verkkosivulla.</Text>
        </View>
        <Field
          label="Sähköposti"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <Field
          ref={passwordRef}
          label="Salasana"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <View style={styles.action}>
          <Button title="Kirjaudu sisään" onPress={submit} disabled={!ready} loading={busy} />
          <TextButton title="Unohditko salasanan?" onPress={forgot} />
          {Boolean(sent) && (
            <Text style={styles.sent} accessibilityLiveRegion="polite">
              {sent}
            </Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, paddingHorizontal: GUTTER },
  heading: { gap: 10, marginTop: 48, marginBottom: 20 },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  error: { marginTop: 14, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.error },
  action: { gap: 8, marginTop: 32 },
  sent: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
})
