import { useRef, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { translateAuthError } from '../../../frontend/src/lib/authErrors'
import BidropLogo from '../components/BidropLogo'
import { Button, Title } from '../components/ui'
import { supabase } from '../lib/supabase'
import { colors, fonts, GUTTER } from '../theme'

function Field({ label, ref, ...input }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={[styles.field, focused && styles.focused]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...input}
      />
    </View>
  )
}

export default function SignIn() {
  const insets = useSafeAreaInsets()
  const passwordRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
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
  field: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  focused: { borderBottomColor: colors.black },
  label: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
  input: { marginTop: 4, paddingVertical: 4, fontFamily: fonts.semibold, fontSize: 16, color: colors.black, outlineStyle: 'none' },
  error: { marginTop: 14, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.error },
  action: { marginTop: 32 },
})
