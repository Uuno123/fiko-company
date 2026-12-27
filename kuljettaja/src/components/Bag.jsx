import Svg, { Path } from 'react-native-svg'
import { colors } from '../theme'

// Musta paperikassi ilmoituksen reunaan. Ei logoa.
export default function Bag({ size = 76 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <Path d="M29 25C28 8 40 5 43 9s5 9 5 14" fill="none" stroke="#b98a52" strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M36 26c-1-16 11-20 15-15s5 9 5 14" fill="none" stroke="#d2a368" strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M17 26l40-3 5 48-47 3z" fill={colors.black} />
      <Path d="M57 23l8 5 4 40-7 3z" fill="#2e2e2c" />
      <Path d="M57 23l8 5-4 20z" fill="#3d3d3a" />
      <Path d="M17 26l40-3 .4 4-40.7 3z" fill="#2a2a28" />
    </Svg>
  )
}
