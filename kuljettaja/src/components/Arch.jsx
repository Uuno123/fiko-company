import { StyleSheet } from 'react-native'
import Svg, { Ellipse } from 'react-native-svg'
import { colors } from '../theme'

export const ARCH = 26

// Bidropin kaari sivuvalikon oikeaan reunaan, koko korkeudelta.
export function SideArch() {
  return (
    <Svg width={ARCH} height="100%" viewBox="0 0 1 2" preserveAspectRatio="none" style={styles.side} pointerEvents="none">
      <Ellipse cx={0} cy={1} rx={1} ry={1} fill={colors.white} />
    </Svg>
  )
}

const styles = StyleSheet.create({
  side: { position: 'absolute', top: 0, right: -ARCH + 0.5 },
})
