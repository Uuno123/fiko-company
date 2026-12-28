import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, fonts } from '../theme'

const HEIGHT = 132
const BAR_MAX = 24
// Pienikin summa näkyy.
const MIN = 4

// Pylväät: bars = [{ label, cents, description }]. Valittu on musta ja muut harmaita.
// Koko sarake on painettava, jotta ohuisiinkin pylväisiin osuu.
export default function BarChart({ bars, selected, onSelect }) {
  const top = Math.max(...bars.map((bar) => bar.cents), 1)
  return (
    <View>
      <View style={styles.bars}>
        {bars.map((bar, index) => (
          <Pressable
            key={bar.description}
            disabled={!bar.cents}
            onPress={() => onSelect(index)}
            accessibilityRole="button"
            accessibilityLabel={bar.description}
            accessibilityState={{ selected: index === selected }}
            style={styles.column}
          >
            {bar.cents > 0 && <View style={[styles.bar, { height: Math.max(MIN, (bar.cents / top) * HEIGHT) }, index === selected && styles.selected]} />}
          </Pressable>
        ))}
      </View>
      <View style={styles.labels} aria-hidden>
        {bars.map((bar, index) => (
          <View key={bar.description} style={styles.labelBox}>
            <Text style={[styles.label, index === selected && styles.selectedLabel]} numberOfLines={1}>
              {bar.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', height: HEIGHT, borderBottomWidth: 1, borderColor: colors.starOff },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 1 },
  bar: { width: '100%', maxWidth: BAR_MAX, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: '#c4c5c0' },
  selected: { backgroundColor: colors.black },
  labels: { flexDirection: 'row', marginTop: 8 },
  // Kuukauden nimet ovat leveämpiä kuin pylväs, joten ne saavat jatkua viereiseen tyhjään.
  labelBox: { flex: 1, alignItems: 'center', height: 20 },
  label: { minWidth: 26, textAlign: 'center', fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: colors.gray },
  selectedLabel: { fontFamily: fonts.semibold, color: colors.black },
})
