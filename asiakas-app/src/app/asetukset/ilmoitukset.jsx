import { StyleSheet, Text, View } from 'react-native'
import { SettingsTopBar, settingsStyles } from '../../components/SettingsUI'
import { colors, fonts } from '../../theme'

// Ilmoitukset: näkymä poistettu, linkki jää (käyttäjän pyyntö 8.12.2026).
// Sivulla vain "Tulossa pian" kuten verkkosivulla. Aiempi sisältö löytyy
// git-historiasta.
export default function NotificationsScreen() {
  return (
    <View style={settingsStyles.screen}>
      <SettingsTopBar title="Ilmoitukset" />
      <View style={settingsStyles.content}>
        <Text style={styles.title}>Tulossa pian</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: 8, fontFamily: fonts.headingBold, fontSize: 22, color: colors.black },
})
