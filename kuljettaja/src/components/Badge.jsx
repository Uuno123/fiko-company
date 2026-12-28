import { StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'
import SolidIcon from './SolidIcon'

// Pieni värillinen merkki hinnan yläpuolella kuten Uber Eatsissa (käyttäjä 28.12.2026).
// Musta: asiakas vastasi, vihreä: sopii matkaan, punainen: olet myöhässä (vain ajossa).
// large: tieto, jonka mukaan toimitaan, eli ovelle vai käteen.
export default function Badge({ icon, title, color, large = false }) {
  return (
    <View style={[styles.badge, large && styles.large, { backgroundColor: color }]}>
      <SolidIcon name={icon} size={large ? 17 : 13} color={colors.white} />
      <Text style={[styles.text, large && styles.largeText]}>{title}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, height: 26, paddingLeft: 8, paddingRight: 10, borderRadius: 7, marginBottom: 6 },
  large: { gap: 7, height: 36, paddingLeft: 11, paddingRight: 14, borderRadius: 9, marginBottom: 0 },
  text: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, color: colors.white },
  largeText: { fontSize: 16, lineHeight: 22 },
})
