import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useNavigation, useRouter } from 'expo-router'
import { Bell, ChevronDown, UserRound } from 'lucide-react-native'
import PromoCarousel from '../../components/PromoCarousel'
import FlatCategoryRow from '../../components/FlatCategoryRow'
import CategoryList from '../../components/CategoryList'
import AddressSheet from '../../components/AddressSheet'
import { DealPanel, HomeRow } from '../../components/HomeSection'
import { FeedEnd, HomeSkeleton } from '../../components/HomeExtras'
import { buildHomeSections } from '../../lib/homeRows'
import { useRestaurants } from '../../lib/restaurants'
import { useAuth } from '../../lib/auth'
import { useActiveOrderId } from '../../lib/activeOrders'
import { addAddress, removeAddress, selectAddress, updateAddress, useDeliveryAddresses } from '../../lib/deliveryAddresses'
import { colors, fonts } from '../../theme'
import { useTabBarSpace } from '../../lib/tabBar'

// Koti: header (käyttäjä, osoite, kello), hakupalkki, kuvapromo ja
// ravintolarivit tarjouspaneeleineen (lib/homeRows.js). Ketjulogojen rivi
// poistettu 14.12.2026 (käyttäjä: poista brändi-ikonit).
export default function HomeScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const tabSpace = useTabBarSpace()
  const { session, customer } = useAuth()
  // Kello: käynnissä olevan tilauksen seurantaan, muuten kaikkiin tilauksiin (18.11.2026).
  const activeOrderId = useActiveOrderId()
  const hasActiveOrder = Boolean(activeOrderId)
  const { restaurants, status, refreshing, refresh } = useRestaurants()

  // Valittu toimitusosoite (tilin osoite tai laitteelle lisätty, lib/deliveryAddresses.js):
  // ilman sitä ei "Aivan nurkan takana" -riviä.
  const { addresses, selected } = useDeliveryAddresses(customer)
  const [addressSheetOpen, setAddressSheetOpen] = useState(false)
  const address = useMemo(
    () => (selected ? { label: selected.full, lat: selected.lat, lng: selected.lng } : null),
    [selected],
  )
  const sections = useMemo(() => buildHomeSections(restaurants, address), [restaurants, address])
  const openRestaurant = (restaurant) => router.push(`/ravintola/${restaurant.id}`)
  // Tarjoukset avaa oman tarjoussivun (app/tarjoukset.jsx, 17.11.2026), muut haun.
  const searchFor = (q) =>
    q === 'Tarjoukset' ? router.push('/tarjoukset') : router.push({ pathname: '/haku', params: { q, t: String(Date.now()) } })
  // Ruokakuvakkeet avaavat kategoriasivun kuten verkkosivulla (käyttäjä 14.12.2026).
  // Näkyy Kodin headerin alla, jotta header ja alapalkki jäävät (käyttäjä 14.12.2026).
  // Rivien nuolet avaavat saman näkymän rivin otsikolla ja ravintoloilla.
  const [category, setCategory] = useState(null)
  const openCategory = (q, label) => (q === 'Tarjoukset' ? router.push('/tarjoukset') : setCategory({ q, label }))
  const closeCategory = useCallback(() => setCategory(null), [])
  // Koti-välilehden painallus palaa kategoriasta etusivulle.
  const navigation = useNavigation()
  useEffect(() => navigation.addListener('tabPress', () => setCategory(null)), [navigation])

  return (
    <View style={styles.screen}>
      {/* Kategoria-/rivisivulla ei Kodin headeria (käyttäjä 16.12.2026). */}
      {category ? null : (
        <>
        {/* Header (käyttäjän pyyntö 15.11.2026): vain osoite, kello ja käyttäjä. */}
        <View style={[styles.siteHeader, { paddingTop: insets.top }]}>
          {/* Oma asettelu (20.11.2026, ei Woltin käyttäjä-osoite-kello -keskitystä):
              vasemmalla "Tuodaan heti" ja osoite, oikealla kello ja käyttäjä
              harmailla pyöreillä taustoilla (16.12.2026). */}
          <View style={styles.siteHeaderRow}>
            <Pressable
              onPress={() => setAddressSheetOpen(true)}
              style={({ pressed }) => [styles.address, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Vaihda toimitusosoite"
            >
              <Text style={styles.addressLabel}>Tuodaan heti</Text>
              <View style={styles.addressRow}>
                <Text style={styles.addressValue} numberOfLines={1}>
                  {selected ? shortAddress(selected.full) : 'Minne tuodaan?'}
                </Text>
                <ChevronDown size={19} strokeWidth={2.6} color={colors.orange} />
              </View>
            </Pressable>

            <Pressable
              hitSlop={8}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              accessibilityRole="button"
              onPress={() => router.push(activeOrderId ? `/tilaus/${activeOrderId}` : '/tilaukset')}
              accessibilityLabel={hasActiveOrder ? 'Tilaukset ja ilmoitukset, tilaus käynnissä' : 'Tilaukset ja ilmoitukset'}
            >
              <Bell size={20} strokeWidth={1.9} color={colors.black} />
              {/* Oranssi pallo vain, kun on ilmoitettavaa: käynnissä oleva tilaus. */}
              {hasActiveOrder ? <View style={styles.bellDot} /> : null}
            </Pressable>
            <Pressable
              onPress={() => router.push(session ? '/tili' : '/kirjautuminen')}
              hitSlop={8}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={session ? 'Tili' : 'Kirjaudu sisään'}
            >
              <UserRound size={20} strokeWidth={1.9} color={colors.black} />
            </Pressable>
          </View>
        </View>
        </>
      )}

      {category ? (
        <CategoryList
          term={category.q}
          title={category.label}
          subtitle={category.subtitle}
          items={category.items}
          restaurants={restaurants}
          address={address}
          onBack={closeCategory}
          onOpen={openRestaurant}
        />
      ) : (
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabSpace + 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.orange} colors={[colors.orange]} />
        }
      >
        {/* Ruokakategoriat heti headerin alla; hakukenttä poistettu (16.12.2026), haku on alapalkissa. */}
        <View style={{ marginTop: 18 }}>
          <FlatCategoryRow onSelect={openCategory} />
        </View>

        {status === 'loading' ? (
          <HomeSkeleton />
        ) : status === 'error' ? (
          <Text style={styles.message}>Ravintoloiden haku epäonnistui. Vedä alas yrittääksesi uudelleen.</Text>
        ) : (
          <>
            {sections.map((section, index) => (
              <Fragment key={section.key}>
                {section.type === 'row' ? (
                  <HomeRow section={section} first={index === 0} onOpen={openRestaurant} onSeeAll={() => setCategory({ label: section.title, subtitle: section.subtitle, items: section.items })} />
                ) : (
                  <DealPanel
                    section={section}
                    onOpen={openRestaurant}
                    onSeeAll={() =>
                      section.type === 'deals' ? router.push('/tarjoukset') : setCategory({ label: section.title, subtitle: section.subtitle, items: section.items })
                    }
                  />
                )}
                {/* Bannerit toisen ravintolarivin jälkeen, kuten webissä (14.12.2026). */}
                {index === 1 ? (
                  <View style={styles.bannerWrap}>
                    <View style={styles.bannerDivider} />
                    <PromoCarousel
                      onPress={(item) =>
                        // Ravintolabanneri avaa ravintolan, löytymättä haun (17.12.2026).
                        item.restaurant
                          ? (() => {
                              const match = restaurants.find((r) => r.name?.toLowerCase().includes(item.restaurant.toLowerCase()))
                              return match ? openRestaurant(match) : searchFor(item.restaurant)
                            })()
                          : !item.action
                          ? null
                          : item.action === 'deals'
                          ? router.push('/tarjoukset')
                          : searchFor(item.action === 'free' ? 'Ilmainen kuljetus' : 'Kaikki ravintolat')
                      }
                    />
                  </View>
                ) : null}
              </Fragment>
            ))}
            {/* Loppu: ravintolat päättyvät tähän (15.11.2026). */}
            {sections.length > 0 ? <FeedEnd onBrowse={() => searchFor('Kaikki ravintolat')} /> : null}
          </>
        )}
      </ScrollView>
      )}

      {/* Osoitteesta ensin lista: tallennetut osoitteet ja "Lisää uusi osoite" (16.11.2026). */}
      <AddressSheet
        visible={addressSheetOpen}
        onClose={() => setAddressSheetOpen(false)}
        addresses={addresses}
        selectedId={selected?.id ?? null}
        onSelect={(id) => {
          selectAddress(id)
          setAddressSheetOpen(false)
        }}
        onAdd={(picked) => {
          addAddress(picked)
          setAddressSheetOpen(false)
        }}
        onUpdate={updateAddress}
        onRemove={removeAddress}
        onEditHome={
          session
            ? () => {
                setAddressSheetOpen(false)
                router.push('/asetukset/osoite')
              }
            : null
        }
      />
    </View>
  )
}

// "Metsurintie 27, 70100 Kuopio" -> "Metsurintie 27, Kuopio" (kuten verkkosivulla).
function shortAddress(full) {
  const parts = String(full).split(',').map((part) => part.trim())
  if (parts.length < 2) return full
  const city = parts[parts.length - 1].replace(/^\d{5}\s*/, '')
  return `${parts[0]}, ${city}`
}

const styles = StyleSheet.create({
  // Bannerien yläpuolella sisennetty jakoviiva kuten webissä (14.12.2026).
  bannerWrap: { marginTop: 14 },
  bannerDivider: { height: 2, marginHorizontal: 16, marginBottom: 14, backgroundColor: '#ececea' },
  screen: { flex: 1, backgroundColor: colors.surface },
  pressed: { opacity: 0.6 },
  siteHeader: {
    zIndex: 2,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e6e6e3',
  },
  siteHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#f1f1ef',
    backgroundColor: colors.orange,
  },
  // Harmaat pyöreät taustat kellolle ja käyttäjälle (käyttäjä 16.12.2026).
  iconButton: { width: 40, height: 40, marginLeft: 2, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#f1f1ef' },
  address: { flex: 1, alignItems: 'flex-start', marginRight: 6 },
  // Pelkkä osoite + musta nuoli kuten DoorDashissa (käyttäjä 16.12.2026).
  addressLabel: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' },
  addressValue: { flexShrink: 1, fontFamily: fonts.headingBold, fontSize: 18, letterSpacing: -0.2, color: colors.black },
  message: {
    marginTop: 40,
    paddingHorizontal: 32,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textMuted,
  },
})
