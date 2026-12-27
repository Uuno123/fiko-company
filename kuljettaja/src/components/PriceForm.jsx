import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Minus, Plus } from 'lucide-react-native'
import { DELIVERY_BID, bidInputText, clampBidCents, isBidInRange, parseBidInput } from '../../../frontend/src/lib/deliveryTime'
import { formatEuro } from '../lib/home'
import { colors, fonts } from '../theme'
import { Button, RoundButton } from './ui'

const STEP = 50

// Oma hinta: napeista 0,50 € kerrallaan tai kirjoittamalla tarkka summa.
// askedCents: asiakas tarjosi tämän. Hinta alkaa siitä, ja nappi hyväksyy sen,
// kunnes kuljettaja muuttaa hintaa (käyttäjän valinta demoista 27.12.2026).
export default function PriceForm({ bidCents, askedCents = null, onSubmit }) {
  const startCents = askedCents ?? bidCents
  const [text, setText] = useState(bidInputText(startCents))
  const cents = parseBidInput(text)
  const valid = isBidInRange(cents)
  const step = (change) => setText(bidInputText(clampBidCents((cents ?? startCents) + change)))

  return (
    <>
      {askedCents != null && (
        <Text style={styles.told}>
          <Text style={styles.asked}>Asiakas tarjoaa {formatEuro(askedCents)}</Text>, sinä tarjosit {formatEuro(bidCents)}
        </Text>
      )}
      <View style={[styles.price, askedCents != null && styles.close]}>
        <View style={styles.amount}>
          <View>
            {/* Näkymätön teksti antaa kentälle leveyden, jotta € pysyy luvun vieressä. */}
            <Text style={[styles.number, styles.size]} aria-hidden importantForAccessibility="no" accessibilityElementsHidden>
              {text || '0'}
            </Text>
            <TextInput
              value={text}
              onChangeText={setText}
              keyboardType="decimal-pad"
              maxLength={5}
              selectTextOnFocus
              accessibilityLabel="Oma hinta euroina"
              style={[styles.number, styles.input]}
            />
          </View>
          <Text style={styles.number}>€</Text>
        </View>
        <RoundButton Icon={Minus} label="Pienennä hintaa" onPress={() => step(-STEP)} />
        <RoundButton Icon={Plus} label="Suurenna hintaa" onPress={() => step(STEP)} />
      </View>
      {!valid && (
        <Text style={styles.error}>{`Hinnan pitää olla ${bidInputText(DELIVERY_BID.minCents)}–${formatEuro(DELIVERY_BID.maxCents)}.`}</Text>
      )}
      <Button title={valid ? `${cents === askedCents ? 'Hyväksy' : 'Tarjoa'} ${formatEuro(cents)}` : 'Tarjoa'} disabled={!valid} onPress={() => onSubmit(cents)} />
    </>
  )
}

const styles = StyleSheet.create({
  price: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 },
  close: { marginTop: 6 },
  told: { marginTop: 14, fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.gray },
  asked: { fontFamily: fonts.semibold, color: colors.black },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  number: { fontFamily: fonts.bold, fontSize: 36, lineHeight: 48, letterSpacing: -1.4, color: colors.black },
  size: { minWidth: 24, paddingRight: 5, opacity: 0 },
  input: { ...StyleSheet.absoluteFill, height: 48, padding: 0, includeFontPadding: false, textAlignVertical: 'center', outlineStyle: 'none' },
  error: { marginTop: -8, marginBottom: 14, fontFamily: fonts.regular, fontSize: 14, color: colors.error },
})
