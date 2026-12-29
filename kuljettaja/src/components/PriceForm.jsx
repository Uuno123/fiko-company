import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Minus, Plus } from 'lucide-react-native'
import { DELIVERY_BID, bidInputText, clampBidCents, isBidInRange, parseBidInput } from '../../../frontend/src/lib/deliveryTime'
import { formatEuro } from '../lib/home'
import { colors, fonts, texts } from '../theme'
import Slider from './Slider'
import TimeLeft, { useSecondsLeft } from './TimeLeft'
import { RoundButton } from './ui'

const STEP = 50

// Oma hinta ylimpänä vasemmalla ja leveä säädin alimpana (käyttäjän kuva 28.12.2026).
// children: keikan tiedot hinnan ja napin välissä.
// Hinta: napeista 0,50 € kerrallaan tai kirjoittamalla tarkka summa.
// askedCents: asiakas tarjosi tämän. Hinta alkaa siitä, ja nappi hyväksyy sen,
// kunnes kuljettaja muuttaa hintaa (käyttäjän valinta demoista 27.12.2026).
// expiresAt: tähän asti hinnasta voi sopia. Aika näkyy säätimessä.
// text, onText: hinta tekstinä. Se on ylempänä, jotta se säilyy, kun valittu keikka vaihtuu.
// hint: selite hinnan alla. Tuntiansiota ei näytetä, jottei kuljettaja jätä sen takia keikkoja
// ottamatta (käyttäjä 30.12.2026).
// blocked: hintaan ei voi nyt vastata, ja tämä teksti kertoo säätimessä miksi.
export default function PriceForm({ text, onText, bidCents, askedCents = null, expiresAt, hint, blocked, onSubmit, children }) {
  const startCents = askedCents ?? bidCents
  const expired = useSecondsLeft(expiresAt) === 0
  const cents = parseBidInput(text)
  const valid = isBidInRange(cents)
  const step = (change) => onText(bidInputText(clampBidCents((cents ?? startCents) + change)))
  const action = blocked ? blocked : expired ? 'Aika loppui' : valid ? `${cents === askedCents ? 'Hyväksy' : 'Tarjoa'} ${formatEuro(cents)}` : 'Tarjoa'

  return (
    <>
      <View style={styles.price}>
        <View style={styles.amount}>
          <View>
            {/* Näkymätön teksti antaa kentälle leveyden, jotta se on luvun levyinen. */}
            <Text style={[styles.number, styles.size]} aria-hidden importantForAccessibility="no" accessibilityElementsHidden>
              {text || '0'}
            </Text>
            <TextInput
              value={text}
              onChangeText={(next) => onText(next.replace('.', ','))}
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
      {!valid ? (
        <Text style={styles.wrong}>{`Hinnan pitää olla ${bidInputText(DELIVERY_BID.minCents)}–${formatEuro(DELIVERY_BID.maxCents)}.`}</Text>
      ) : askedCents == null ? (
        Boolean(hint) && <Text style={styles.told}>{hint}</Text>
      ) : (
        <Text style={styles.told}>
          <Text style={styles.asked}>Asiakas tarjoaa {formatEuro(askedCents)}</Text>, sinä tarjosit {formatEuro(bidCents)}
        </Text>
      )}
      {children}
      <Slider title={action} aside={<TimeLeft until={expiresAt} />} disabled={!valid || expired || Boolean(blocked)} onChange={() => onSubmit(cents)} />
    </>
  )
}

const styles = StyleSheet.create({
  price: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  amount: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  number: texts.big,
  size: { minWidth: 24, paddingRight: 7, opacity: 0 },
  input: { ...StyleSheet.absoluteFill, height: 44, padding: 0, includeFontPadding: false, textAlignVertical: 'center', outlineStyle: 'none' },
  told: { ...texts.body, marginTop: 4 },
  asked: { fontFamily: fonts.semibold, color: colors.black },
  wrong: { marginTop: 4, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, color: colors.black },
})
