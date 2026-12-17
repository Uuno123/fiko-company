import { useEffect, useMemo, useState } from 'react'
import { BackHandler, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import RestaurantCard from './RestaurantCard'
import ScrollTitleBar, { TITLE_BAR, useStuckOnScroll } from './ScrollTitleBar'
import { CATEGORY_NAMES, allFillerRestaurants, dealsFillerRestaurants, isDealsQuery } from '../../../frontend/src/lib/categories'
import { quickFilterForQuery } from '../../../frontend/src/lib/quickFilters'
import { searchRestaurants } from '../../../frontend/src/lib/searchEngine'
import { offerBadge } from '../../../frontend/src/lib/offers'
import { haversineKm } from '../../../frontend/src/lib/deliveryTime'
import { colors, fonts } from '../theme'
import { useTabBarSpace } from '../lib/tabBar'

const SIDE = 16
const byRating = (a, b) => (b.rating ?? 0) - (a.rating ?? 0)

// Otsikon ja korttien välissä (käyttäjä 17.12.2026): ravintoloiden määrä ja
// pienet harmaat suodatinnapit.
const FILTERS = [
  { key: 'all', label: 'Kaikki' },
  { key: 'deals', label: 'Tarjoukset', test: (r) => Boolean(offerBadge(r)) },
  { key: 'free', label: 'Ilmainen kuljetus', test: (r) => Boolean(r.free_delivery) },
  // Lähelläni: lähin ensin valitusta toimitusosoitteesta (17.12.2026).
  { key: 'near', label: 'Lähelläni', near: true },
  { key: 'top', label: 'Paras arvio', sort: byRating },
]

// Kategorianäkymä kuten verkkosivulla (käyttäjä 14.12.2026): etusivun
// ruokakuvake (esim. Pizzat) tai rivin nuoli näyttää ison otsikon punaisella
// pisteellä ja ravintolat isoina kortteina allekkain. Kodin sisällä, jotta
// alapalkki jää näkyviin, mutta ilman Kodin headeria (16.12.2026): ylhäällä
// pelkkä nuoli ilman taustaa, ja kun iso otsikko vierii pois, esiin liukuu
// valkoinen header, jossa nuoli ja sivun nimi (esim. "Aivan nurkan takana").
// term = kategoria tai pikasuodatin (Ilmainen kuljetus), title = otsikko.
// items: valmis lista (etusivun rivin nuoli näyttää saman rivin ravintolat).
export default function CategoryList({ term, title, subtitle, items, restaurants, address, onBack, onOpen }) {
  const tabSpace = useTabBarSpace()
  const insets = useSafeAreaInsets()
  const { stuck, onScroll } = useStuckOnScroll()
  const [filter, setFilter] = useState('all')

  // Androidin takaisin-painike palaa Kotiin.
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

  const shown = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter)
    let list = f?.test ? results.filter(f.test) : results
    if (f?.sort) list = [...list].sort(f.sort)
    if (f?.near && address?.lat != null) {
      list = list
        .map((r) =>
          r.lat != null && r.lng != null
            ? { ...r, distance_km: haversineKm({ lat: Number(r.lat), lng: Number(r.lng) }, address) }
            : r,
        )
        .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity))
    }
    return list
  }, [results, filter, address])

  return (
    <View style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={(item) => String(item.id ?? item.name)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: SIDE, paddingTop: insets.top + TITLE_BAR, paddingBottom: tabSpace + 16 }}
        ListHeaderComponent={
          <View style={styles.head}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
              <Text style={styles.dot}>.</Text>
            </Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            <Text style={styles.count}>
              {shown.length} {shown.length === 1 ? 'ravintola' : 'ravintolaa'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filters}
              contentContainerStyle={{ gap: 8, paddingHorizontal: SIDE }}
            >
              {FILTERS.map((f) => {
                const active = f.key === filter
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.7 }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>Tästä kategoriasta ei löytynyt vielä ravintoloita.</Text>}
        ItemSeparatorComponent={() => <View style={{ height: 26 }} />}
        renderItem={({ item }) => (
          <RestaurantCard
            restaurant={item}
            imageAspect={2.1}
            showDistance={filter === 'near'}
            onPress={item.isPlaceholder ? undefined : () => onOpen(item)}
          />
        )}
      />

      <ScrollTitleBar title={title} onBack={onBack} stuck={stuck} />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Otsikko + harmaa alaotsikko (käyttäjä 15.12.2026); väli kortteihin 34.
  head: { marginTop: 4, marginBottom: 24 },
  count: { marginTop: 6, fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  // Napit reunasta reunaan (listan sivumarginaali kumotaan).
  filters: { marginTop: 16, marginHorizontal: -SIDE },
  chip: { height: 34, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 17, backgroundColor: '#f1f1ef' },
  chipActive: { backgroundColor: colors.black },
  chipText: { fontFamily: fonts.semibold, fontSize: 13.5, color: colors.black },
  chipTextActive: { color: '#ffffff' },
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
