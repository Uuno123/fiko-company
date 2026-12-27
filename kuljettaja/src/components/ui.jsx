import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, floating, fonts } from '../theme'

// Otsikko ja Bidropin punainen piste, kuten verkkosivulla.
export function Title({ children, center = false, lines }) {
  return (
    <Text style={[styles.title, center && styles.center]} numberOfLines={lines} accessibilityRole="header">
      {children}
      <Text style={styles.dot}>.</Text>
    </Text>
  )
}

export function Button({ title, Icon, onPress, light = false, disabled = false, loading = false }) {
  const off = disabled || loading
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy: loading }}
      style={({ pressed }) => [styles.button, light && styles.light, disabled && styles.disabled, pressed && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={light ? colors.black : colors.white} />
      ) : (
        <View style={styles.buttonRow}>
          {Icon && <Icon size={19} strokeWidth={2} color={disabled ? colors.gray : light ? colors.black : colors.white} />}
          <Text style={[styles.buttonText, light && styles.lightText, disabled && styles.disabledText]}>{title}</Text>
        </View>
      )}
    </Pressable>
  )
}

export function BodyText({ children }) {
  return <Text style={styles.text}>{children}</Text>
}

// Pelkkä tekstinappi: ohita, peru, takaisin.
export function TextButton({ title, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}>
      <Text style={styles.textButtonLabel}>{title}</Text>
    </Pressable>
  )
}

// Pieni harmaa nappi rivin päässä.
export function Pill({ title, label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Text style={styles.pillText}>{title}</Text>
    </Pressable>
  )
}

// Pyöreä nappi: valkoinen ja varjo kartan päällä (onMap), muuten harmaa.
// small: takaisin-nuoli kartan päällä. Osuma-alue on silti yhtä iso.
export function RoundButton({ Icon, label, onPress, onMap = false, small = false, style }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={small ? 8 : 0}
      style={({ pressed }) => [styles.round, small && styles.small, onMap && styles.onMap, style, pressed && styles.pressed]}
    >
      <Icon size={small ? 17 : 21} strokeWidth={2} color={colors.black} />
    </Pressable>
  )
}

// Koko näytön viesti ja sen napit.
export function Message({ title, text, children }) {
  return (
    <View style={styles.message}>
      <Title center>{title}</Title>
      <Text style={[styles.text, styles.center]}>{text}</Text>
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  )
}

const styles = StyleSheet.create({
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: colors.black },
  dot: { color: colors.red },
  center: { textAlign: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 28,
    backgroundColor: colors.black,
  },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  buttonText: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  light: { borderColor: '#d6d6d2', backgroundColor: colors.white },
  lightText: { color: colors.black },
  disabled: { borderColor: colors.fill, backgroundColor: colors.fill },
  disabledText: { color: colors.gray },
  textButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  textButtonLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  pill: { height: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 22, backgroundColor: colors.fill },
  pillText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  round: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.fill },
  small: { width: 34, height: 34, borderRadius: 17 },
  onMap: { backgroundColor: colors.white, ...floating },
  pressed: { opacity: 0.75 },
  message: { flex: 1, justifyContent: 'center', gap: 12, paddingHorizontal: 32, backgroundColor: colors.white },
  actions: { gap: 12, marginTop: 24 },
})
