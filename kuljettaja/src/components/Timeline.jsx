import { StyleSheet, Text, View } from 'react-native'
import { clock } from '../lib/now'
import { colors, fonts } from '../theme'

const DOT = 24

// Matkan jana: pysähdykset ajojärjestyksessä. Numero on sama kuin kartan merkissä.
export default function Timeline({ stops, now }) {
  return (
    <View style={styles.timeline}>
      {stops.map((stop, index) => {
        const pickup = stop.kind === 'pickup'
        const { restaurant, dropoff } = stop.gig
        return (
          <View key={`${stop.gig.id}-${stop.kind}`} style={styles.stop}>
            <Text style={styles.time}>{clock(now + stop.arriveMin * 60_000)}</Text>
            <View style={styles.rail}>
              {index > 0 && <View style={[styles.line, styles.above]} />}
              {index < stops.length - 1 && <View style={[styles.line, styles.below]} />}
              <View style={styles.dot}>
                <Text style={styles.number}>{index + 1}</Text>
              </View>
            </View>
            <View style={styles.texts}>
              <Text style={styles.strong} numberOfLines={1}>
                {pickup ? restaurant.name : dropoff.area}
              </Text>
              <Text style={styles.small} numberOfLines={1}>
                {pickup ? `Nouto${stop.waitMin ? `, odotusta ${stop.waitMin} min` : ''}` : `Toimitus, ${restaurant.name}`}
              </Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  timeline: { marginVertical: 8 },
  stop: { flexDirection: 'row', alignItems: 'center', height: 50 },
  time: { width: 48, fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  rail: { width: DOT, height: '100%', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', left: DOT / 2 - 1, width: 2, backgroundColor: colors.black },
  above: { top: 0, bottom: '50%' },
  below: { top: '50%', bottom: 0 },
  dot: { width: DOT, height: DOT, alignItems: 'center', justifyContent: 'center', borderRadius: DOT / 2, backgroundColor: colors.black },
  number: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 16, color: colors.white },
  texts: { flex: 1, gap: 1, marginLeft: 16 },
  strong: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, color: colors.gray },
})
