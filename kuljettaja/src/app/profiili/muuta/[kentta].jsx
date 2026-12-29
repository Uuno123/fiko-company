import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Check } from 'lucide-react-native'
import Field from '../../../components/Field'
import Page from '../../../components/Page'
import { BodyText, Button } from '../../../components/ui'
import { FIELDS, saveChange } from '../../../lib/changes'
import { useSession } from '../../../lib/session'
import { colors, GUTTER, texts } from '../../../theme'

// Yhden oman tiedon muuttaminen: kenttä tai valinta ja nappi. Tallennuksen jälkeen
// palataan, ja rivi kertoo uuden tiedon tai että muutosta tarkistetaan.
export default function ChangeField() {
  const { kentta } = useLocalSearchParams()
  const field = FIELDS[kentta]
  if (!field) return <Page title="Profiili" fallback="/profiili"><BodyText>Tietoa ei löytynyt.</BodyText></Page>
  return <Form name={kentta} field={field} />
}

function Form({ name, field }) {
  const router = useRouter()
  const { courier, refresh } = useSession()
  const { title, direct, secret, input, options, clean = (text) => text.trim(), isValid, hint, proof } = field
  const old = courier[name] ?? ''
  const [value, setValue] = useState(secret ? '' : old)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const changed = Boolean(value.trim()) && clean(value) !== clean(old)

  async function save() {
    if (busy || !changed) return
    if (isValid && !isValid(value)) {
      setError(hint)
      return
    }
    setBusy(true)
    setError('')
    const failed = await saveChange(courier, name, value)
    if (failed) {
      setError(failed)
      setBusy(false)
      return
    }
    refresh()
    if (router.canGoBack()) router.back()
    else router.replace('/profiili')
  }

  const need = changed && proof?.(value)
  return (
    <Page title={title} fallback="/profiili">
      {options ? (
        <View accessibilityRole="radiogroup">
          {Object.entries(options).map(([key, label]) => (
            <Pressable key={key} onPress={() => setValue(key)} accessibilityRole="radio" aria-checked={key === value} style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
              <Text style={[texts.row, styles.fill]}>{label}</Text>
              {key === value && <Check size={20} strokeWidth={2.4} color={colors.black} />}
            </Pressable>
          ))}
        </View>
      ) : (
        <Field
          label={title}
          value={value}
          onChangeText={(text) => {
            setValue(text)
            setError('')
          }}
          placeholderTextColor={colors.icon}
          returnKeyType="done"
          onSubmitEditing={save}
          autoFocus
          {...input}
        />
      )}
      {!direct && <BodyText>{['Tarkistamme muutoksen, ennen kuin se tulee voimaan.', need].filter(Boolean).join(' ')}</BodyText>}
      {Boolean(error) && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button title={direct ? 'Tallenna' : 'Lähetä tarkistettavaksi'} onPress={save} disabled={!changed} loading={busy} />
    </Page>
  )
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 62, marginHorizontal: -GUTTER, paddingHorizontal: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  fill: { flex: 1 },
  error: { ...texts.small, color: colors.error },
  pressed: { opacity: 0.6 },
})
