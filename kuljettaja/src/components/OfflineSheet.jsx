import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { duration } from '../lib/dates'
import { clock } from '../lib/now'
import { GUTTER } from '../theme'
import Sheet from './Sheet'
import TimeWheel from './TimeWheel'
import { Button, TextButton } from './ui'

const STEP = 30 * 60_000
const FIRST = 15 * 60_000
const CHOICES = 18
// Ilman aiempaa valintaa rulla alkaa noin kahden tunnin päästä.
const USUAL = 4

// Ajastettu lopetus: aika pyöritetään rullasta kuten herätyskellossa ja
// vahvistetaan napista. Puolen tunnin välein, yhdeksän tuntia eteenpäin.
// selected ja onSelect(aika): millisekunteina, null = ei ajastusta.
export default function OfflineSheet({ selected, onSelect, onClose }) {
  const [now] = useState(() => Date.now())
  const start = Math.ceil((now + FIRST) / STEP) * STEP
  const times = Array.from({ length: CHOICES }, (_, index) => start + index * STEP)
  // Pian koittava valinta näkyy vielä, vaikka sitä ei enää tarjota.
  if (selected && !times.includes(selected)) times.unshift(selected)
  const [time, setTime] = useState(selected ?? times[USUAL])

  return (
    <Sheet title="Milloin ajo loppuu?" text={`${duration(now, time)} päästä`} onClose={onClose}>
      {(close) => (
        <View style={styles.content}>
          <TimeWheel times={times} selected={time} onChange={setTime} />
          <Button title={`Aja klo ${clock(time)} asti`} onPress={() => close(() => onSelect(time))} />
          {selected && <TextButton title="Poista ajastus" onPress={() => close(() => onSelect(null))} />}
        </View>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingHorizontal: GUTTER },
})
