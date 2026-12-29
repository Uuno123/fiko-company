import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ChevronDown, ChevronRight, Phone } from 'lucide-react-native'
import { about, useNow } from '../lib/now'
import { callPhone } from '../lib/phone'
import { colors, fonts, GUTTER, texts } from '../theme'
import HomeRow from './HomeRow'
import { countText } from './Items'
import PeekRow from './PeekRow'
import Sheet from './Sheet'
import Slider from './Slider'
import TallPanel, { HugeValue, StopName } from './TallPanel'
import { Button, RoundButton, TextButton } from './ui'

// Minuutit vaihtuvat näkymässä heti, kun aika kuluu.
const TICK_MS = 1000

// "Maija V."
function shortName(name = '') {
  const [first, last] = name.trim().split(/\s+/)
  return last ? `${first} ${last[0]}.` : first
}

// Tietokannassa numero on muotoa "FIKO-0912".
const shortNumber = (number) => `#${String(number).replace(/^\D+/, '')}`

// Ruoan tila yhtenä rivinä ja sama lyhyesti, kun paneeli on pienenä. Valmis vasta, kun
// ravintola on merkinnyt sen: pelkkä arvion ylittyminen ei tee ruoasta valmista.
function foodState({ readyAt, doneAt }, now) {
  if (doneAt && now >= doneAt) return { ready: true, text: 'Valmis noudettavaksi', peek: { value: 'Valmis' } }
  const minutes = Math.ceil((readyAt - now) / 60_000)
  if (minutes <= 0) return { text: 'Valmistuu pian', peek: { value: 'Pian' } }
  return { text: `Valmistellaan · ${minutes} min · ${about(readyAt)}`, peek: { value: `${minutes} min`, note: `valmis ${about(readyAt)}` } }
}

// Tuotteet yhtenä rivinä, joka avautuu listaksi.
function ItemsRow({ items }) {
  const [open, setOpen] = useState(false)
  const Chevron = open ? ChevronDown : ChevronRight
  return (
    <>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.items, pressed && styles.pressed]}>
        <View style={styles.fill}>
          <Text style={styles.strong}>{countText(items)}</Text>
          {!open && (
            <Text style={texts.smallNote} numberOfLines={1}>
              {items.map(({ quantity, name }) => `${quantity} ${name}`).join(', ')}
            </Text>
          )}
        </View>
        <Chevron size={24} strokeWidth={2} color={colors.icon} style={styles.chevron} />
      </Pressable>
      {open && (
        <View style={styles.list}>
          {items.map(({ quantity, name }) => (
            <View key={name} style={styles.item}>
              <Text style={[styles.strong, styles.count]}>{quantity}</Text>
              <Text style={[styles.name, styles.fill]}>{name}</Text>
            </View>
          ))}
        </View>
      )}
    </>
  )
}

// Ravintolassa: lähes koko näyttö (käyttäjän valinta demoista 30.12.2026). Ravintola ja
// soitto, tilausnumero isolla, ruoan tila, tuotteet ja apu riveinä, säädin alhaalla. Säädin on
// harmaa, kunnes ruoka on valmis: se toimii silti, mutta kysyy ensin. Ei noutokoodia, vaan
// tilaus tunnistetaan numerosta. Toimitusta ei voi perua itse, vaan apua saa tuesta.
export default function PickupPanel({ stop, card, pickUp }) {
  const { restaurant, dropoff, orderNumber, items } = stop.gig
  const router = useRouter()
  const now = useNow(TICK_MS)
  const [asking, setAsking] = useState(false)
  const food = foodState(stop.gig, now)
  const number = shortNumber(orderNumber)
  return (
    <>
      <TallPanel
        card={card}
        peek={<PeekRow title={`Tilaus ${number}`} text={restaurant.name} {...food.peek} />}
        footer={<Slider title="Ruoka mukana" soft={!food.ready} onChange={food.ready ? pickUp : () => setAsking(true)} />}
      >
        <View style={styles.place}>
          <View style={styles.fill}>
            <Text style={texts.note}>Nouto ravintolasta</Text>
            <StopName>{restaurant.name}</StopName>
            {Boolean(restaurant.address) && <Text style={texts.note}>{restaurant.address}</Text>}
          </View>
          {Boolean(restaurant.phone) && <RoundButton Icon={Phone} label={`Soita: ${restaurant.name}`} onPress={() => callPhone(restaurant.phone)} />}
        </View>

        <HugeValue label="Tilausnumero" value={number} />
        <Text style={texts.note}>{shortName(dropoff.customer)}</Text>

        <View style={styles.status} accessible accessibilityLiveRegion="polite">
          <View style={[styles.dot, food.ready && styles.done]} />
          <Text style={[styles.strong, styles.statusText]}>{food.text}</Text>
        </View>

        <ItemsRow items={items} />
        <HomeRow line title="Tilauksessa on ongelma" onPress={() => router.push('/tuki/tilaus')} />
        <HomeRow line title="Asiakastuki" onPress={() => router.push('/tuki')} />
      </TallPanel>

      {asking && (
        <Sheet title="Saitko ruoan jo mukaasi?" text="Ravintola ei ole vielä merkinnyt tilausta valmiiksi." onClose={() => setAsking(false)}>
          {(close) => (
            <View style={styles.answers}>
              <Button title="Kyllä, ruoka on mukana" onPress={() => close(pickUp)} />
              <TextButton title="Ei vielä" onPress={() => close()} />
            </View>
          )}
        </Sheet>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16, marginBottom: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.orange },
  done: { backgroundColor: colors.green },
  statusText: { fontFamily: fonts.semibold, fontVariant: ['tabular-nums'] },
  items: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  strong: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 23, color: colors.black },
  chevron: { marginRight: -7 },
  pressed: { opacity: 0.5 },
  list: { marginTop: -6, paddingBottom: 10 },
  item: { flexDirection: 'row', paddingVertical: 5 },
  count: { width: 28 },
  name: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: colors.black },
  answers: { paddingHorizontal: GUTTER },
})
