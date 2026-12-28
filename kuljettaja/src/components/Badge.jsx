import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'
import SolidIcon from './SolidIcon'

// Pieni värillinen merkki hinnan yläpuolella kuten Uber Eatsissa (käyttäjä 28.12.2026).
// Musta: asiakas vastasi, vihreä: sopii matkaan. Punainen on vain hylkäämiselle.
export default function Badge({ icon, title, color }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <SolidIcon name={icon} size={13} color={colors.white} />
      <Text style={styles.text}>{title}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, height: 26, paddingLeft: 8, paddingRight: 10, borderRadius: 7, marginBottom: 6 },
  text: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.white },
})
