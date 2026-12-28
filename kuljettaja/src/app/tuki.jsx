import { StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Page from '../components/Page'
import PlainRow from '../components/PlainRow'
import { SUPPORT_TOPICS } from '../lib/support'
import { colors, fonts, texts } from '../theme'

// Asiakastuki Woltin mallilla (käyttäjä 28.12.2026): lista aiheista, ja aihe
// avautuu omalle sivulleen.
export default function Support() {
  const router = useRouter()
  return (
    <Page title="Asiakastuki">
      <View style={styles.head}>
        <Text style={texts.heading} accessibilityRole="header">
          Miten voimme auttaa?
        </Text>
        <Text style={styles.small}>Hätätilanteessa soita 112</Text>
      </View>
      <View>
        {Object.entries(SUPPORT_TOPICS).map(([key, [title]]) => (
          <PlainRow key={key} title={title} onPress={() => router.push(`/tuki/${key}`)} />
        ))}
      </View>
    </Page>
  )
}

const styles = StyleSheet.create({
  head: { gap: 2, marginTop: 8, marginBottom: -12 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
})
