import { useEffect, useMemo } from 'react'
import { BackHandler, FlatList, StyleSheet, Text, View } from 'react-native'
import RestaurantCard from './RestaurantCard'
import { CATEGORY_NAMES, allFillerRestaurants, dealsFillerRestaurants, isDealsQuery } from '../../../frontend/src/lib/categories'
import { quickFilterForQuery } from '../../../frontend/src/lib/quickFilters'
import { searchRestaurants } from '../../../frontend/src/lib/searchEngine'
import { colors, fonts } from '../theme'

const SIDE = 16
const byRating = (a, b) => (b.rating ?? 0) - (a.rating ?? 0)

// Kategorianäkymä kuten verkkosivulla (käyttäjä 14.12.2026): etusivun
// ruokakuvake (esim. Pizzat) näyttää Kodin headerin alla ison otsikon
// punaisella pisteellä ja ravintolat isoina kortteina allekkain. Header ja
// alapalkki jäävät näkyviin, siksi tämä on Kodin sisällä eikä oma sivu.
// term = kategoria tai pikasuodatin (Ilmainen kuljetus), title = otsikko.
// items: valmis lista (etusivun rivin nuoli näyttää saman rivin ravintolat).
export default function CategoryList({ term, title, subtitle, items, restaurants, onBack, onOpen }) {
  // Ei takaisin-nuolta (käyttäjä 14.12.2026): Koti-välilehti tai Androidin
  // takaisin-painike palaa Kotiin.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack()
      return true
    })
    return () => sub.remove()
  }, [onBack])

  const results = useMemo(() => {
    if (items) return items
    const names = new Set(restaurants.map((r) => r.name))
    const pool = [...restaurants, ...allFillerRestaurants().filter((r) => !names.has(r.name))]
    if (isDealsQuery(term)) return dealsFillerRestaurants()
    if (CATEGORY_NAMES.includes(term)) return pool.filter((r) => r.category === term).sort(byRating)
    const quick = quickFilterForQuery(term)
    if (quick) return pool.filter(quick.test).sort(byRating)
    return searchRestaurants(pool, term)
  }, [items, restaurants, term])

  return (
    <FlatList
      data={results}
      keyExtractor={(item) => String(item.id ?? item.name)}
      contentContainerStyle={{ paddingHorizontal: SIDE, paddingBottom: 32 }}
      ListHeaderComponent={
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          <Text style={styles.dot}>.</Text>
        </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>Tästä kategoriasta ei löytynyt vielä ravintoloita.</Text>}
      ItemSeparatorComponent={() => <View style={{ height: 26 }} />}
      renderItem={({ item }) => (
        <RestaurantCard
          restaurant={item}
          imageAspect={2.1}
          onPress={item.isPlaceholder ? undefined : () => onOpen(item)}
        />
      )}
    />
  )
}

const styles = StyleSheet.create({
  // Otsikko + harmaa alaotsikko (käyttäjä 15.12.2026); väli kortteihin 34.
  head: { marginTop: 18, marginBottom: 34 },
  subtitle: { marginTop: 4, fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.textMuted },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 30,
    lineHeight: 37,
    letterSpacing: -0.6,
    color: colors.black,
  },
  dot: { color: colors.orange, fontFamily: fonts.heading, fontSize: 40 },
  empty: { marginTop: 20, fontFamily: fonts.regular, fontSize: 14.5, color: colors.textMuted },
})
