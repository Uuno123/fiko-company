import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Tabs } from 'expo-router'
import { House, Search, ShoppingCart, UserRound } from 'lucide-react-native'
import { TAB_BAR_HEIGHT, useTabBarOffset } from '../../lib/tabBar'
import { useCart } from '../../lib/cart'
import { colors, fonts } from '../../theme'

// Kelluva alapalkki kuten isoissa ruokalähetyssovelluksissa (käyttäjä
// 16.12.2026, kuvat Just Eatista ja DoorDashista): pyöristetty valkoinen
// palkki varjolla irti näytön reunoista, aktiivisen välilehden ikonin takana
// vaalea punainen pilleri. Palkki kelluu sisällön päällä irti alareunasta,
// sisältö näkyy sen alta (näkymät varaavat tilan: lib/tabBar.js).
// Tilaukset poistettu palkista ja tilalle Tili (käyttäjä 16.12.2026);
// tilaukset aukeavat Kodin kellosta.
const TABS = {
  ravintolat: { title: 'Koti', Icon: House },
  haku: { title: 'Haku', Icon: Search },
  ostoskori: { title: 'Ostoskori', Icon: ShoppingCart },
  tili: { title: 'Tili', Icon: UserRound },
}

// Expo Router 58 antaa palkille emitterin ja navigateToTabin (ei navigationia).
function FloatingTabBar({ state, emitter, navigateToTab }) {
  const offset = useTabBarOffset()
  // Haussa ja ostoskorissa ei alapalkkia (käyttäjä 16.12.2026); omat sulkunapit.
  if (['haku', 'ostoskori'].includes(state.routes[state.index]?.name)) return null
  const { count } = useCart()
  return (
    <View style={[styles.wrap, { bottom: offset }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name]
          if (!tab) return null
          const focused = state.index === index
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
            if (!focused && !event.defaultPrevented) navigateToTab(route.key)
          }
          const badge = route.name === 'ostoskori' && count > 0 ? count : null
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={tab.title}
            >
              {/* Tausta aina määritelty (läpinäkyvä / vaalea punainen) eikä näkymää
                  litistetä: Androidilla pyöristys katosi ja pilleri näkyi neliönä,
                  kun tausta lisättiin vasta välilehteä vaihdettaessa (16.12.2026). */}
              <View
                collapsable={false}
                style={[styles.pill, { backgroundColor: focused ? colors.orangeSoft : 'transparent' }]}
              >
                <tab.Icon size={21} strokeWidth={focused ? 2.2 : 1.9} color={focused ? colors.orange : '#55585e'} />
                {badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {tab.title}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.surface } }}
    >
      <Tabs.Screen name="ravintolat" options={{ title: 'Koti' }} />
      <Tabs.Screen name="haku" options={{ title: 'Haku' }} />
      <Tabs.Screen name="ostoskori" options={{ title: 'Ostoskori' }} />
      <Tabs.Screen name="tilaukset" options={{ title: 'Tilaukset' }} />
      <Tabs.Screen name="tili" options={{ title: 'Tili' }} />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: TAB_BAR_HEIGHT,
    paddingHorizontal: 6,
    borderRadius: 33,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  pill: { width: 54, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, overflow: 'visible' },
  label: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, color: '#55585e' },
  labelActive: { fontFamily: fonts.semibold, color: colors.black },
  badge: {
    position: 'absolute',
    top: -3,
    right: 6,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: colors.orange,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 10.5, lineHeight: 13, color: '#ffffff' },
})
