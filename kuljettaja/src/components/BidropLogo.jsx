import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { LOGO_ACCENT_PATH, LOGO_DESCENT, LOGO_HEIGHT, LOGO_LETTERS_PATH, LOGO_ORANGE, LOGO_WIDTH } from '../../../frontend/src/lib/logoPaths'
import { colors } from '../theme'

// Sama sanamerkki kuin verkkosivulla.
export default function BidropLogo({ height = 30 }) {
  const full = LOGO_HEIGHT + LOGO_DESCENT
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Bidrop">
      <Svg width={(height * LOGO_WIDTH) / full} height={height} viewBox={`0 0 ${LOGO_WIDTH} ${full}`}>
        <Path d={LOGO_LETTERS_PATH} fill={colors.black} />
        <Path d={LOGO_ACCENT_PATH} fill={LOGO_ORANGE} />
      </Svg>
    </View>
  )
}
