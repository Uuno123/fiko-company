import { useState } from 'react'
import { duration } from '../lib/dates'
import { clock } from '../lib/now'
import Sheet from './Sheet'

const STEP = 30 * 60_000
const FIRST = 15 * 60_000
const CHOICES = 18
const NEVER = 'never'

// Ajastetun lopetuksen ajat puolen tunnin välein, yhdeksän tuntia eteenpäin.
// selected ja onSelect(aika): millisekunteina, null = ei ajastusta.
export default function OfflineSheet({ selected, onSelect, onClose }) {
  const [now] = useState(() => Date.now())
  const start = Math.ceil((now + FIRST) / STEP) * STEP
  const times = Array.from({ length: CHOICES }, (_, index) => start + index * STEP)
  // Pian koittava valinta näkyy vielä, vaikka sitä ei enää tarjota.
  if (selected && !times.includes(selected)) times.unshift(selected)
  return (
    <Sheet
      title="Milloin ajo loppuu?"
      options={[
        { key: NEVER, title: 'Ei ajastusta', text: 'Lopetat itse liukusäätimestä' },
        ...times.map((time) => ({ key: time, title: clock(time), text: `${duration(now, time)} päästä` })),
      ]}
      selected={selected ?? NEVER}
      onSelect={(key) => onSelect(key === NEVER ? null : key)}
      onClose={onClose}
    />
  )
}
