import { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Check, ChevronRight, Clock, Plus, Search, SlidersHorizontal, X } from 'lucide-react-native'
import RestaurantCard, { FadeImage } from '../../components/RestaurantCard'
import FilterBar from '../../components/FilterBar'
import FilterSheet from '../../components/FilterSheet'
import { CATEGORY_NAMES, allFillerRestaurants, dealsFillerRestaurants, isDealsQuery } from '../../../../frontend/src/lib/categories'
import { quickFilterForQuery } from '../../../../frontend/src/lib/quickFilters'
import { searchRestaurants } from '../../../../frontend/src/lib/searchEngine'
import { formatEta } from '../../../../frontend/src/lib/delivery'
import { DELIVERY_BID } from '../../../../frontend/src/lib/deliveryTime'
import { formatPrice } from '../../../../frontend/src/lib/format'
import { formatStars } from '../../../../frontend/src/lib/score'
import { offerBadge } from '../../../../frontend/src/lib/offers'
import { reviewCountFor } from '../../../../frontend/src/lib/demoReviews'
import { areAllGroupsValid, buildSelectedOptionsPayload, getDefaultSelection, getOptionGroups } from '../../../../frontend/src/lib/menuOptions'
import { imageUri, useRestaurants } from '../../lib/restaurants'
import { clearSearches, forgetSearch, rememberSearch, useRecentSearches } from '../../lib/recentSearches'
import { addItem } from '../../lib/cart'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useDeliveryAddresses } from '../../lib/deliveryAddresses'
import { EMPTY_FILTERS, applyFilters, categoriesOf, countActiveFilters } from '../../lib/restaurantFilters'
import { colors, fonts } from '../../theme'

const SIDE = 16
const webOutline = Platform.select({ web: { outlineStyle: 'none' }, default: null })
const byRating = (a, b) => (b.rating ?? 0) - (a.rating ?? 0)

// Hakusivu samanlaiseksi kuin verkkosivun puhelinhaku (käyttäjä 14.12.2026):
// - tyhjänä: viimeisimmät haut pillereinä, "Kuopion kärjessä tänään" top 5
//   numeroituna ja ruokalajit kuvallisina laattoina (web SearchStart.jsx)
// - kirjoittaessa: "Ravintolat ja kaupat" vaakarivinä ja "Hakutulokset"
//   kuvallisina tuotteina +-napilla (web SearchSuggest.jsx)
// - haku lähetettynä / "Katso kaikki": Hakutulokset-sivu isoin kortein ja
//   suodattimin (web SearchResults.jsx).
export default function SearchScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { restaurants } = useRestaurants()
  // t: aikaleima jokaisella avauksella - sama hakusana uudelleen ei jätä vanhaa hakua.
  const { q, focus, t } = useLocalSearchParams()
  const [query, setQuery] = useState(typeof q === 'string' ? q : '')
  const [submitted, setSubmitted] = useState(null)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef(null)
  const { customer } = useAuth()
  const { selected } = useDeliveryAddresses(customer)
  const address = useMemo(
    () => (selected ? { label: selected.full, lat: selected.lat, lng: selected.lng } : null),
    [selected],
  )
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [filterOpen, setFilterOpen] = useState(false)
  const activeCount = countActiveFilters(filters)

  // Kodin linkit (?q=): hakusana kenttään ja ehdotukset näkyviin, ei erillistä tulossivua (14.12.2026).
  useEffect(() => {
    if (typeof q !== 'string') return
    Promise.resolve().then(() => {
      setQuery(q)
      setSubmitted(null)
    })
  }, [q, t])

  // Kodin hakupalkki (?focus=1): tyhjä kenttä ja kursori kenttään.
  useEffect(() => {
    if (focus !== '1') return
    if (typeof q !== 'string')
      Promise.resolve().then(() => {
        setQuery('')
        setSubmitted(null)
      })
    setTimeout(() => inputRef.current?.focus(), 50)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, t])

  const pool = useMemo(() => {
    const names = new Set(restaurants.map((r) => r.name))
    return [...restaurants, ...allFillerRestaurants().filter((r) => !names.has(r.name))]
  }, [restaurants])

  const term = query.trim()
  const mode = submitted && submitted === term ? 'results' : term ? 'suggest' : 'start'

  function submit(value) {
    const clean = String(value ?? '').trim()
    if (!clean) return
    rememberSearch(clean)
    setQuery(clean)
    setSubmitted(clean)
    inputRef.current?.blur()
  }

  // Linkki hakunäkymän sisällä (viimeisin haku, ruokalaji): hakusana kenttään
  // ja ehdotukset näkyviin kuten kirjoittaessa, ei erillistä tulossivua (14.12.2026).
  function searchFor(value) {
    const clean = String(value ?? '').trim()
    if (!clean) return
    rememberSearch(clean)
    setQuery(clean)
    setSubmitted(null)
  }

  function openRestaurant(restaurant) {
    if (term) rememberSearch(term)
    if (!restaurant.isPlaceholder) router.push(`/ravintola/${restaurant.id}`)
  }

  function close() {
    setQuery('')
    setSubmitted(null)
    inputRef.current?.blur()
    router.navigate('/ravintolat')
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <View style={styles.bar}>
        <View style={[styles.field, focused && styles.fieldFocused]}>
          <Search size={19} strokeWidth={2.3} color={colors.black} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={() => submit(query)}
            placeholder="Mitä tekis mieli?"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, webOutline]}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Hae Bidropista"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8} style={styles.clear} accessibilityLabel="Tyhjennä haku">
              <X size={13} strokeWidth={2.4} color={colors.black} />
            </Pressable>
          ) : null}
        </View>
        {mode === 'results' ? (
          <Pressable
            onPress={() => setFilterOpen(true)}
            style={({ pressed }) => [styles.round, pressed && styles.roundPressed]}
            accessibilityRole="button"
            accessibilityLabel={activeCount ? `Suodata, ${activeCount} valittu` : 'Suodata'}
          >
            <SlidersHorizontal size={18} strokeWidth={2.2} color={colors.black} />
            {activeCount ? (
              <View style={styles.filterDot}>
                <Text style={styles.filterDotText}>{activeCount}</Text>
              </View>
            ) : null}
          </Pressable>
        ) : (
          <Pressable
            onPress={close}
            style={({ pressed }) => [styles.round, pressed && styles.roundPressed]}
            accessibilityRole="button"
            accessibilityLabel="Sulje haku"
          >
            <X size={19} strokeWidth={2.2} color={colors.black} />
          </Pressable>
        )}
      </View>

      {mode === 'start' ? (
        <SearchStart pool={pool} onSearch={searchFor} onOpen={openRestaurant} />
      ) : mode === 'suggest' ? (
        <SearchSuggest query={term} pool={pool} onSeeAll={() => submit(term)} onOpen={openRestaurant} router={router} />
      ) : (
        <SearchResults
          term={submitted}
          pool={pool}
          filters={filters}
          setFilters={setFilters}
          filterOpen={filterOpen}
          setFilterOpen={setFilterOpen}
          address={address}
          onSearch={searchFor}
          onOpen={openRestaurant}
        />
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------
// Aloitusnäkymä (web SearchStart.jsx)

function SearchStart({ pool, onSearch, onOpen }) {
  const insets = useSafeAreaInsets()
  const recent = useRecentSearches()
  const top = useMemo(
    () => pool.filter((r) => !r.isPlaceholder || r.image_url).sort(byRating).slice(0, 5),
    [pool],
  )

  // Ensimmäinen kuvallinen ravintola kustakin ruokalajista ("Kebab & Pizza" osuu myös Kebab- ja Pizza-ravintoloihin).
  const tiles = useMemo(() => {
    const imageFor = (category) => {
      const words = category.toLowerCase().split(/\s*&\s*/)
      return (
        pool.find((r) => r.image_url && r.category && words.some((w) => r.category.toLowerCase().includes(w)))?.image_url ?? null
      )
    }
    return CATEGORY_NAMES.filter((c) => !CATEGORY_NAMES.some((o) => o !== c && o.toLowerCase().startsWith(`${c.toLowerCase()} `)))
      // "Kebab & Pizza" näkyy pelkkänä "Pizzat" (käyttäjä 16.12.2026: vain jompikumpi).
      .map((name) => ({ name, label: name === 'Kebab & Pizza' ? 'Pizzat' : name, query: name === 'Kebab & Pizza' ? 'Pizza' : name, image: imageFor(name) }))
      .filter((c) => c.image)
      .slice(0, 6)
  }, [pool])

  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.startContent, { paddingBottom: insets.bottom + 24 }]}>
      {recent.length > 0 ? (
        <View>
          <View style={styles.head}>
            <Text style={styles.headTitle}>Viimeisimmät</Text>
            <Pressable onPress={clearSearches} hitSlop={8} accessibilityRole="button">
              <Text style={styles.headAction}>Tyhjennä</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {recent.map((item) => (
              <View key={item} style={styles.chip}>
                <Pressable onPress={() => onSearch(item)} style={styles.chipMain} accessibilityRole="button">
                  <Clock size={14} strokeWidth={2.2} color={colors.textMuted} />
                  <Text style={styles.chipText}>{item}</Text>
                </Pressable>
                <Pressable onPress={() => forgetSearch(item)} hitSlop={6} style={styles.chipX} accessibilityLabel={`Poista haku ${item}`}>
                  <X size={13} strokeWidth={2.4} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {top.length > 0 ? (
        <View>
          <View style={styles.head}>
            <Text style={styles.headTitle}>Kuopion kärjessä tänään</Text>
          </View>
          {top.map((r, index) => {
            const uri = imageUri(r.image_url)
            const meta = [
              r.category,
              r.rating != null ? `${formatStars(r.rating)} ★ (${reviewCountFor(r)})` : null,
              formatEta(r.pickup_estimate_minutes),
            ]
              .filter(Boolean)
              .join(' · ')
            return (
              <Pressable
                key={r.id ?? r.name}
                onPress={() => (r.isPlaceholder ? onSearch(r.name) : onOpen(r))}
                style={({ pressed }) => [styles.topRow, index > 0 && styles.topRowBorder, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${index + 1}. ${r.name}`}
              >
                <Text style={styles.rank}>{index + 1}</Text>
                <View style={styles.topThumb}>{uri ? <FadeImage uri={uri} style={styles.fill} /> : null}</View>
                <View style={styles.topInfo}>
                  <Text style={styles.topName} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={styles.topMeta} numberOfLines={1}>
                    {meta}
                  </Text>
                </View>
                <ChevronRight size={18} strokeWidth={2} color="#b9b9b5" />
              </Pressable>
            )
          })}
        </View>
      ) : null}

      {tiles.length > 0 ? (
        <View>
          <View style={styles.head}>
            <Text style={styles.headTitle}>Ruokalajit</Text>
          </View>
          <View style={styles.tiles}>
            {tiles.map((tile) => (
              <Pressable
                key={tile.name}
                onPress={() => onSearch(tile.query)}
                style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
                accessibilityRole="button"
              >
                <Text style={styles.tileName} numberOfLines={2}>
                  {tile.label}
                </Text>
                <View style={styles.tileImage}>
                  <FadeImage uri={imageUri(tile.image)} style={styles.fill} />
                  {/* Kuva häivytetään vasemmalta laatan pohjaväriin kuten webissä. */}
                  <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
                    <Defs>
                      <LinearGradient id="tilefade" x1="0" y1="0" x2="1" y2="0">
                        <Stop offset="0" stopColor="#f5f5f3" stopOpacity="1" />
                        <Stop offset="0.45" stopColor="#f5f5f3" stopOpacity="0" />
                      </LinearGradient>
                    </Defs>
                    <Rect x="0" y="0" width="100%" height="100%" fill="url(#tilefade)" />
                  </Svg>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  )
}

// ---------------------------------------------------------------------------
// Ehdotukset kirjoittaessa (web SearchSuggest.jsx)

function SearchSuggest({ query, pool, onSeeAll, onOpen, router }) {
  const insets = useSafeAreaInsets()
  const [itemResults, setItemResults] = useState([])
  const [restaurantResults, setRestaurantResults] = useState([])
  const [shopItems, setShopItems] = useState([])

  // Sama tietokantahaku kuin webissä, sietää pieniä kirjoitusvirheitä (0027).
  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(() => {
      supabase.rpc('search_menu_items', { search_term: query }).then(({ data }) => {
        if (!cancelled) setItemResults(data ?? [])
      })
      supabase.rpc('search_restaurants', { search_term: query }).then(({ data }) => {
        if (!cancelled) setRestaurantResults(data ?? [])
      })
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])

  const shownRestaurants = useMemo(() => {
    const seen = new Set(restaurantResults.map((r) => r.id))
    const fromItems = []
    for (const item of itemResults) {
      if (!item.restaurant_id || seen.has(item.restaurant_id)) continue
      seen.add(item.restaurant_id)
      fromItems.push({
        id: item.restaurant_id,
        name: item.restaurant_name,
        image_url: item.restaurant_image_url,
        is_open: item.restaurant_is_open,
        rating: item.restaurant_rating,
        free_delivery: item.restaurant_free_delivery,
        pickup_estimate_minutes: item.restaurant_pickup_estimate_minutes,
      })
    }
    // Kategoria, Tarjoukset ja pikasuodattimet (esim. Ilmainen kuljetus) kuten tulossivulla.
    const quick = quickFilterForQuery(query)
    const special = isDealsQuery(query)
      ? dealsFillerRestaurants()
      : CATEGORY_NAMES.includes(query)
        ? pool.filter((r) => r.category === query).sort(byRating)
        : quick
          ? pool.filter(quick.test).sort(byRating)
          : null
    const engine = special ?? searchRestaurants([...pool, ...restaurantResults], query)
    const names = new Set(engine.map((r) => r.name?.toLowerCase()))
    return [...engine, ...fromItems.filter((r) => !names.has(r.name?.toLowerCase()))]
  }, [restaurantResults, itemResults, query, pool])

  // Osuvien oikeiden ravintoloiden kuvalliset tuotteet ("burger" -> Big Arch).
  const shopKey = useMemo(
    () =>
      shownRestaurants
        .filter((r) => !r.isPlaceholder && r.id && !String(r.id).startsWith('demo'))
        .slice(0, 6)
        .map((r) => r.id)
        .join(','),
    [shownRestaurants],
  )
  useEffect(() => {
    if (!shopKey) {
      Promise.resolve().then(() => setShopItems([]))
      return undefined
    }
    let cancelled = false
    supabase
      .from('menu_items')
      .select('id, name, price_cents, image_url, restaurant_id, restaurants(name)')
      .in('restaurant_id', shopKey.split(','))
      .not('image_url', 'is', null)
      .limit(12)
      .then(({ data }) => {
        if (!cancelled) setShopItems((data ?? []).map((i) => ({ ...i, restaurant_name: i.restaurants?.name ?? '' })))
      })
    return () => {
      cancelled = true
    }
  }, [shopKey])

  const shownItems = useMemo(() => {
    const seen = new Set()
    return [...itemResults, ...shopItems]
      .filter((i) => i.image_url && i.restaurant_id && !seen.has(i.id) && seen.add(i.id))
      .slice(0, 10)
  }, [itemResults, shopItems])

  const shopById = useMemo(() => {
    const map = new Map()
    for (const r of [...pool, ...shownRestaurants]) if (r.id) map.set(r.id, r)
    for (const i of itemResults)
      if (i.restaurant_id && !map.has(i.restaurant_id))
        map.set(i.restaurant_id, {
          free_delivery: i.restaurant_free_delivery,
          pickup_estimate_minutes: i.restaurant_pickup_estimate_minutes,
          rating: i.restaurant_rating,
        })
    return map
  }, [pool, shownRestaurants, itemResults])

  const fallback = useMemo(
    () => pool.filter((r) => !r.isPlaceholder && r.is_open !== false).sort(byRating).slice(0, 8),
    [pool],
  )

  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.suggestContent, { paddingBottom: insets.bottom + 24 }]}>
      {shownRestaurants.length > 0 ? (
        <View>
          <View style={[styles.head, styles.padded]}>
            <Text style={styles.headTitle}>Ravintolat ja kaupat</Text>
            <Pressable onPress={onSeeAll} hitSlop={8} accessibilityRole="button">
              <Text style={styles.headAction}>Katso kaikki</Text>
            </Pressable>
          </View>
          <FlatList
            horizontal
            data={shownRestaurants}
            keyExtractor={(r) => String(r.id ?? r.name)}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.suggestRail}
            ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
            renderItem={({ item }) => <SuggestCard restaurant={item} onPress={() => onOpen(item)} />}
          />
        </View>
      ) : (
        <View style={styles.padded}>
          <Text style={styles.noHits}>Ei osumia haulla “{query}”.</Text>
          {fallback.length > 0 ? (
            <>
              <View style={styles.head}>
                <Text style={styles.headTitle}>Suosittuja juuri nyt</Text>
              </View>
              <View style={styles.grid}>
                {fallback.map((r) => (
                  <View key={r.id} style={styles.gridCell}>
                    <SuggestCard restaurant={r} onPress={() => onOpen(r)} fluid />
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </View>
      )}

      {shownItems.length > 0 ? (
        <View style={[styles.padded, { marginTop: 26 }]}>
          <View style={styles.head}>
            <Text style={styles.headTitle}>Hakutulokset</Text>
            <Pressable onPress={onSeeAll} hitSlop={8} accessibilityRole="button">
              <Text style={styles.headAction}>Katso kaikki</Text>
            </Pressable>
          </View>
          {shownItems.map((item) => (
            <ItemRow key={item.id} item={item} shop={shopById.get(item.restaurant_id)} router={router} />
          ))}
        </View>
      ) : null}
    </ScrollView>
  )
}

// Toimitusmaksu-rivi ja arvio · aika kahdella rivillä kuten webissä.
function DeliveryMeta({ shop, withRating = false }) {
  if (!shop) return null
  const eta = formatEta(shop.pickup_estimate_minutes)
  const hasRating = withRating && shop.rating != null
  return (
    <>
      <Text style={styles.metaLine} numberOfLines={1}>
        {shop.free_delivery ? (
          <>
            Toimitusmaksu <Text style={styles.priceFree}>{formatPrice(0)}</Text>
          </>
        ) : (
          `Toimitusmaksu alk. ${formatPrice(DELIVERY_BID.minCents)}`
        )}
      </Text>
      {hasRating || eta ? (
        <Text style={styles.metaLine} numberOfLines={1}>
          {hasRating ? (
            <>
              {formatStars(shop.rating)} <Text style={styles.star}>★</Text> ({reviewCountFor(shop)})
            </>
          ) : null}
          {hasRating && eta ? ' · ' : ''}
          {eta}
        </Text>
      ) : null}
    </>
  )
}

// Ravintolakortti ehdotuksissa: kuva ylhäällä, valkoinen alaosa varjolla.
function SuggestCard({ restaurant: r, onPress, fluid = false }) {
  const uri = imageUri(r.image_url)
  const badge = offerBadge(r)
  return (
    <Pressable
      onPress={r.isPlaceholder ? undefined : onPress}
      disabled={r.isPlaceholder}
      style={({ pressed }) => [styles.sCard, fluid ? null : { width: 200 }, r.is_open === false && { opacity: 0.5 }, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={r.name}
    >
      <View style={styles.sMedia}>
        {uri ? <FadeImage uri={uri} style={styles.fill} /> : null}
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {badge.text}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.sBody}>
        <Text style={styles.sName} numberOfLines={1}>
          {r.name}
        </Text>
        <DeliveryMeta shop={r} withRating />
      </View>
    </Pressable>
  )
}

// Tuoterivi: kuva vasemmalla +-napilla, oikealla hinta, nimi, ravintola ja kuljetus.
// + lisää suoraan koriin; pakollisten valintojen tuote avaa ravintolan sivun.
function ItemRow({ item, shop, router }) {
  const [state, setState] = useState('idle')
  const uri = imageUri(item.image_url)

  async function add() {
    if (state !== 'idle') return
    setState('busy')
    const { data } = await supabase
      .from('menu_items')
      .select('*, menu_item_option_groups(*, menu_item_options(*))')
      .eq('id', item.id)
      .maybeSingle()
    const full = data ?? item
    const groups = getOptionGroups(full)
    const selections = Object.fromEntries(groups.map((g) => [g.id, getDefaultSelection(g)]))
    if (groups.length && !areAllGroupsValid(groups, selections)) {
      setState('idle')
      router.push(`/ravintola/${item.restaurant_id}`)
      return
    }
    const selectedOptions = groups.length ? buildSelectedOptionsPayload(groups, selections) : []
    const delta = selectedOptions.reduce((sum, o) => sum + (o.priceDeltaCents ?? 0), 0)
    addItem({ id: item.restaurant_id, name: item.restaurant_name }, full, 1, {
      selectedOptions,
      unitPriceCents: full.price_cents + delta,
    })
    setState('added')
    setTimeout(() => setState('idle'), 1400)
  }

  return (
    <Pressable
      onPress={() => router.push(`/ravintola/${item.restaurant_id}`)}
      style={({ pressed }) => [styles.itemRow, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.restaurant_name}`}
    >
      <View style={styles.itemThumb}>
        {uri ? <FadeImage uri={uri} style={styles.fill} resizeMode="contain" /> : null}
        <Pressable
          onPress={add}
          hitSlop={6}
          style={[styles.addBtn, state === 'added' && styles.addBtnDone]}
          accessibilityRole="button"
          accessibilityLabel={`Lisää ${item.name} ostoskoriin`}
        >
          {state === 'added' ? (
            <Check size={15} strokeWidth={2.6} color="#ffffff" />
          ) : (
            <Plus size={16} strokeWidth={2.4} color={colors.black} />
          )}
        </Pressable>
      </View>
      <View style={styles.itemInfo}>
        <Text style={styles.itemPrice}>{formatPrice(item.price_cents)}</Text>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.itemShop} numberOfLines={1}>
          {item.restaurant_name}
        </Text>
        <DeliveryMeta shop={shop} withRating />
      </View>
    </Pressable>
  )
}

// ---------------------------------------------------------------------------
// Hakutulokset-sivu (web SearchResults.jsx)

function SearchResults({ term, pool, filters, setFilters, filterOpen, setFilterOpen, address, onSearch, onOpen }) {
  const insets = useSafeAreaInsets()
  const categories = useMemo(() => categoriesOf(pool), [pool])
  const base = useMemo(() => {
    if (isDealsQuery(term)) return dealsFillerRestaurants()
    if (CATEGORY_NAMES.includes(term)) return pool.filter((r) => r.category === term).sort(byRating)
    const filter = quickFilterForQuery(term)
    if (filter) return pool.filter(filter.test).sort(byRating)
    return searchRestaurants(pool, term)
  }, [pool, term])
  const results = useMemo(() => applyFilters(base, filters, address), [base, filters, address])
  const activeCount = countActiveFilters(filters)

  return (
    <>
      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id ?? item.name)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: SIDE, paddingBottom: insets.bottom + 16 }}
        ListHeaderComponent={
          <View>
            <Text style={styles.resultsTitle} accessibilityRole="header">
              Hakutulokset
            </Text>
            <Text style={styles.resultsSub}>haulle “{term}”</Text>
            <View style={{ marginHorizontal: -SIDE, marginTop: 14 }}>
              <FilterBar filters={filters} onOpen={() => setFilterOpen(true)} onChange={setFilters} showButton={false} />
            </View>
            {results.length > 0 ? <Text style={[styles.headTitle, { marginTop: 22, marginBottom: 14 }]}>Ravintolat ja kaupat</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>{`Ei osumia haulle “${term}”`}</Text>
            <Text style={styles.emptyText}>
              {activeCount ? 'Poista jokin rajaus tai kokeile toista sanaa.' : 'Kokeile toista sanaa tai valitse jokin näistä.'}
            </Text>
            <View style={[styles.chips, { justifyContent: 'center', marginTop: 14 }]}>
              {['Tarjoukset', 'Burgerit', 'Pizza', 'Kebab'].map((item) => (
                <Pressable key={item} onPress={() => onSearch(item)} style={[styles.chip, styles.chipSolo]}>
                  <Text style={styles.chipText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 26 }} />}
        renderItem={({ item }) => (
          <RestaurantCard
            restaurant={item}
            imageAspect={2.1}
            showDistance
            onPress={item.isPlaceholder ? undefined : () => onOpen(item)}
          />
        )}
      />
      <FilterSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        value={filters}
        onChange={setFilters}
        resultCount={results.length}
        categories={categories}
        address={address}
      />
    </>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  pressed: { opacity: 0.6 },
  fill: { width: '100%', height: '100%' },
  padded: { paddingHorizontal: SIDE },

  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: SIDE, paddingBottom: 12 },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingLeft: 16,
    paddingRight: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 22,
    backgroundColor: colors.gray100,
  },
  fieldFocused: { borderColor: colors.black, backgroundColor: colors.surface },
  input: { flex: 1, height: '100%', fontFamily: fonts.regular, fontSize: 15.5, color: colors.black },
  clear: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: '#ffffff',
  },
  round: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  roundPressed: { backgroundColor: 'rgba(0,0,0,0.1)' },
  filterDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: colors.surface,
    borderRadius: 9,
    backgroundColor: colors.black,
  },
  filterDotText: { fontFamily: fonts.bold, fontSize: 10, color: '#ffffff' },

  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  headTitle: { fontFamily: fonts.headingBold, fontSize: 18, letterSpacing: -0.2, color: colors.black },
  headAction: { fontFamily: fonts.medium, fontSize: 13.5, color: colors.textMuted },

  // Aloitusnäkymä
  startContent: { gap: 28, paddingHorizontal: SIDE, paddingTop: 8, paddingBottom: 40 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', height: 34, paddingLeft: 12, paddingRight: 4, borderRadius: 17, backgroundColor: '#f3f3f3' },
  chipSolo: { paddingRight: 12 },
  chipMain: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chipText: { fontFamily: fonts.medium, fontSize: 14, color: colors.black },
  chipX: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  topRowBorder: { borderTopWidth: 1, borderTopColor: '#f0f0ee' },
  rank: { width: 26, textAlign: 'center', fontFamily: fonts.heading, fontSize: 27, lineHeight: 30, color: colors.orange },
  topThumb: { width: 54, height: 54, overflow: 'hidden', borderRadius: 12, backgroundColor: colors.gray100 },
  topInfo: { flex: 1, minWidth: 0, gap: 3 },
  topName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.black },
  topMeta: { fontFamily: fonts.regular, fontSize: 12.8, color: colors.textMuted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    width: '48.5%',
    flexGrow: 1,
    flexBasis: '45%',
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: '#f5f5f3',
  },
  tilePressed: { backgroundColor: '#efefec' },
  tileName: { flex: 1, fontFamily: fonts.bold, fontSize: 14, lineHeight: 17, color: colors.black },
  tileImage: { width: 54, height: 64 },

  // Ehdotukset
  suggestContent: { paddingTop: 4, paddingBottom: 40 },
  suggestRail: { paddingHorizontal: SIDE, paddingTop: 2, paddingBottom: 14 },
  noHits: { marginTop: 6, marginBottom: 20, fontFamily: fonts.regular, fontSize: 14.5, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridCell: { flexBasis: '45%', flexGrow: 1 },
  sCard: {
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    shadowColor: '#14150f',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  sMedia: { aspectRatio: 16 / 9, overflow: 'hidden', borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: colors.gray100 },
  sBody: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 2 },
  sName: { marginBottom: 1, fontFamily: fonts.headingBold, fontSize: 15, color: '#202125' },
  badge: {
    position: 'absolute',
    top: 7,
    left: 7,
    maxWidth: '90%',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    backgroundColor: colors.orange,
  },
  badgeText: { fontFamily: fonts.semibold, fontSize: 9.8, color: '#ffffff' },
  metaLine: { fontFamily: fonts.regular, fontSize: 12.8, color: colors.textMuted },
  priceFree: { fontFamily: fonts.semibold, color: colors.orange },
  star: { color: colors.orange },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  itemThumb: { width: 128, height: 104, borderRadius: 12, backgroundColor: '#ffffff' },
  addBtn: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#ffffff',
    shadowColor: '#14150f',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  addBtnDone: { backgroundColor: colors.black },
  itemInfo: { flex: 1, minWidth: 0, gap: 1 },
  itemPrice: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.black },
  itemName: { fontFamily: fonts.headingBold, fontSize: 15.5, color: '#202125' },
  itemShop: { fontFamily: fonts.regular, fontSize: 12.8, color: colors.textMuted },

  // Tulokset
  resultsTitle: { marginTop: 10, fontFamily: fonts.headingBold, fontSize: 30, letterSpacing: -0.6, color: colors.black },
  resultsSub: { marginTop: 2, fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 12 },
  emptyTitle: { textAlign: 'center', fontFamily: fonts.headingBold, fontSize: 19, color: colors.black },
  emptyText: { marginTop: 4, textAlign: 'center', fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
})
