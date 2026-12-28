import { StyleSheet, useWindowDimensions } from 'react-native'
import Svg, { Ellipse, Path } from 'react-native-svg'
import { colors } from '../theme'

export const ARCH = 26

// Bidropin kaari kartan ja valkoisen osan välissä: valkoisen osan yläreunaan.
export default function Arch() {
  const { width } = useWindowDimensions()
  return (
    <Svg width={width} height={ARCH} style={styles.arch} pointerEvents="none">
      <Path d={`M0 ${ARCH + 1} A${width / 2} ${ARCH} 0 0 1 ${width} ${ARCH + 1} Z`} fill={colors.white} />
    </Svg>
  )
}

// Sama kaari pystyssä: sivuvalikon oikeaan reunaan, koko korkeudelta.
export function SideArch() {
  return (
    <Svg width={ARCH} height="100%" viewBox="0 0 1 2" preserveAspectRatio="none" style={styles.side} pointerEvents="none">
      <Ellipse cx={0} cy={1} rx={1} ry={1} fill={colors.white} />
    </Svg>
  )
}

const styles = StyleSheet.create({
  side: { position: 'absolute', top: 0, right: -ARCH + 0.5 },
  arch: { position: 'absolute', top: -ARCH + 0.5, left: 0 },
})
