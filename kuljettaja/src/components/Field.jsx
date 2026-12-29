import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { colors, fonts } from '../theme'

// Tekstikenttä: harmaa selite, teksti ja ohut viiva, joka on musta kirjoittaessa.
export default function Field({ label, ref, ...input }) {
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

const styles = StyleSheet.create({
  field: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  focused: { borderBottomColor: colors.black },
  label: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
  input: { marginTop: 4, paddingVertical: 4, fontFamily: fonts.semibold, fontSize: 16, color: colors.black, outlineStyle: 'none' },
})
