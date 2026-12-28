import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts, GUTTER } from '../theme'
import SolidIcon from './SolidIcon'

const ICON = 21
// Ikonin jälkeinen teksti alkaa tästä.
export const DETAIL_INSET = ICON + 16

// Yksi tieto (Woltin tilaussivun malli, käyttäjä 28.12.2026): pieni harmaa selite,
// sen alla tieto ja oikealla harmaa arvo tai nappi (children). Viiva alkaa tekstin
// kohdalta ja ulottuu näytön reunaan. icon: täytetty musta ikoni alkuun.
export default function Detail({ icon, label, text, value, children }) {
  return (
    <View style={styles.detail}>
      {icon && <SolidIcon name={icon} size={ICON} />}
      <View style={[styles.main, !icon && styles.wide]}>
        <View style={styles.fill}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.text}>{text}</Text>
        </View>
        {Boolean(value) && <Text style={styles.value}>{value}</Text>}
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  detail: { flexDirection: 'row', alignItems: 'center', gap: 16, marginRight: -GUTTER },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 68, paddingVertical: 11, paddingRight: GUTTER, borderBottomWidth: 1, borderColor: colors.line },
  wide: { marginLeft: -GUTTER, paddingLeft: GUTTER },
  fill: { flex: 1 },
  label: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  text: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, letterSpacing: -0.3, color: colors.black },
  value: { fontFamily: fonts.regular, fontSize: 16, color: colors.gray },
})
