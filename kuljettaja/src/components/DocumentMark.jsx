import Svg, { Circle, G, Path } from 'react-native-svg'
import { colors } from '../theme'

const MARKS = {
  approved: 'M50.5 56.5l4 4 7.5-8',
  pending: 'M56 50.5v6l4 2.5',
  missing: 'M56 50v7M56 61.5v.1',
}

// Musta dokumentti ilmoitusrivin päähän (käyttäjä 28.12.2026: kassin tilalle
// jotain muuta). Merkki kertoo tilan: hyväksytty, tarkistetaan tai puuttuu.
export default function DocumentMark({ state, size = 52 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 76 76">
      <G transform="rotate(-7 36 38)">
        <Path d="M19 9h23l13 13v41a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z" fill={colors.black} />
        <Path d="M42 9l13 13H45a3 3 0 0 1-3-3z" fill="#4a4a46" />
        <Path d="M24 31h21M24 40h21M24 49h12" stroke="#8d8d88" strokeWidth={3} strokeLinecap="round" />
      </G>
      <Circle cx={56} cy={56} r={14} fill={state === 'missing' ? colors.red : colors.black} stroke={colors.white} strokeWidth={4} />
      <Path d={MARKS[state]} fill="none" stroke={colors.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
