import { useState } from 'react'
import { Linking, StyleSheet, Text, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import Page from '../../components/Page'
import { BodyText, Button } from '../../components/ui'
import { SUPPORT_EMAIL, SUPPORT_TOPICS } from '../../lib/support'
import { texts } from '../../theme'

// Yksi tuen aihe: ohje ja viesti sähköpostina.
export default function SupportTopic() {
  const { aihe } = useLocalSearchParams()
  const [failed, setFailed] = useState(false)
  const [topic, advice] = SUPPORT_TOPICS[aihe] ?? SUPPORT_TOPICS.muu
  const write = () => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Kuljettaja: ${topic}`)}`).catch(() => setFailed(true))
  return (
    <Page title="Asiakastuki" fallback="/tuki">
      <View style={styles.head}>
        <Text style={texts.heading} accessibilityRole="header">
          {topic}
        </Text>
        <BodyText>{advice}</BodyText>
      </View>
      <Button title="Kirjoita tuelle" onPress={write} />
      {failed && <BodyText>Sähköposti ei auennut. Kirjoita osoitteeseen {SUPPORT_EMAIL}.</BodyText>}
    </Page>
  )
}

const styles = StyleSheet.create({
  head: { gap: 6, marginTop: 8 },
})
