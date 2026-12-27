import { StyleSheet, useWindowDimensions } from 'react-native'
import Svg, { Path } from 'react-native-svg'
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

const styles = StyleSheet.create({
  arch: { position: 'absolute', top: -ARCH + 0.5, left: 0 },
})
