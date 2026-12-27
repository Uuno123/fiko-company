import { useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { photoUrl } from '../lib/profile'
import { colors, fonts } from '../theme'

const SIZE = 52

// Kuljettajan pyöreä kuva. Ilman kuvaa ympyrässä on nimen ensimmäinen kirjain.
export default function Photo({ courier }) {
  const [broken, setBroken] = useState(false)
  const uri = photoUrl(courier)
  if (uri && !broken) return <Image source={{ uri }} onError={() => setBroken(true)} accessibilityLabel="Oma kuva" style={styles.photo} />
  return (
    <View style={[styles.photo, styles.empty]} accessible accessibilityLabel="Ei kuvaa">
      <Text style={styles.letter}>{courier.name?.trim()[0] ?? 'K'}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  photo: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.fill },
  empty: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 26, color: colors.black },
})
