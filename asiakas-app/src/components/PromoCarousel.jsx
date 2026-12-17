import { useEffect, useRef } from 'react'
import { FlatList, Image, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'

import BidropLogo from './BidropLogo'
import { colors, fonts } from '../theme'

// Etusivun mainokset (käyttäjä 16.12.2026: "ei ravintoloita, vain mainoksia"):
// Bidropin omat kampanjat DoorDashin mainoskortin tyyliin. Koodit toimivat
// kassalla (Cart.jsx PROMO_CODES). action: mitä nappi avaa (ravintolat.jsx).
export const PROMO_ITEMS = [
  // Takaisin ravintoloiden bannerikuviin (käyttäjä 17.12.2026), kuva täyttää
  // kortin ja alle teksti. Kuvat ravintoloiden omia: vain suunnitteluun, lupa
  // ennen julkaisua. restaurant: nimi, jolla nappi avaa ravintolan.
  {
    id: 'subway',
    image: 'https://imageproxy.wolt.com/assets/68a861195a13d705dbfaa783',
    restaurant: 'Subway',
    label: 'Sponsoroitu',
    title: 'Subway – tuoreet subit nopeasti',
    description: 'Subit, wrapit ja salaatit juuri sinun valitsemillasi täytteillä. Perillä 10–20 minuutissa.',
    button: 'Tilaa Subwaysta',
  },
  {
    id: 'hesburger',
    image: 'https://imageproxy.wolt.com/assets/67ea79d0e3aca1debaea9cdd',
    restaurant: 'Hesburger',
    label: 'Sponsoroitu',
    title: 'Hesburger – suomalaisten suosikki',
    description: 'Burgerit, ateriat ja ranskalaiset kotiovelle. Perillä 15–25 minuutissa.',
    button: 'Tilaa Hesburgerista',
  },
  {
    id: 'ozaki',
    image: 'https://imageproxy.wolt.com/assets/67332fbb149445354de03f5c',
    restaurant: 'Ozaki',
    label: 'Sponsoroitu',
    title: 'Ozaki Sushi – tuoretta joka päivä',
    description: 'Käsin tehtyä sushia ja sashimia Kuopion keskustasta. Perillä 20–30 minuutissa.',
    button: 'Tilaa Ozakista',
  },
  {
    id: 'fjorno',
    image: 'https://imageproxy.wolt.com/assets/67331c914d55f07b7e8941ef',
    restaurant: 'Fjorno',
    label: 'Sponsoroitu',
    title: 'Fjorno – napolilainen pizza',
    description: 'Kiviuunissa paistettua pizzaa Kuopion torin laidalta, ja kuljetus on ilmainen.',
    button: 'Tilaa Fjornosta',
  },
]

const SIDE = 16
// Bannerit vaihtuvat itsestään tämän välein (käyttäjän pyyntö 16.11.2026).
// Asiakkaan oma pyyhkäisy nollaa ajastimen, jottei kuva vaihdu heti perään.
const AUTO_ADVANCE_MS = 4500

// DoorDashin mainoskortin tyyliin (16.12.2026): värikortti, keskellä valkoinen
// ympyrä Bidrop-logolla, alla lihava otsikko, harmaa kuvaus ja harmaa nappi.
export default function PromoCarousel({ items = PROMO_ITEMS, onPress }) {
  const { width } = useWindowDimensions()
  const slideWidth = width - SIDE * 2
  const listRef = useRef(null)
  const dragStart = useRef(0)
  const indexRef = useRef(0)
  const dragging = useRef(false)
  const lastInteraction = useRef(0)

  function goTo(index) {
    indexRef.current = index
    listRef.current?.scrollToOffset({ offset: index * width, animated: true })
  }

  // Automaattinen vaihto: seuraava kuva, viimeisen jälkeen alkuun.
  useEffect(() => {
    if (items.length < 2) return undefined
    const timer = setInterval(() => {
      if (dragging.current || Date.now() - lastInteraction.current < AUTO_ADVANCE_MS) return
      goTo((indexRef.current + 1) % items.length)
    }, AUTO_ADVANCE_MS)
    return () => clearInterval(timer)
    // goTo käyttää vain refejä ja leveyttä.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, width])

  // Kevyt pyyhkäisy (käyttäjän pyyntö 15.11.2026): pieni veto tai nopea
  // sipaisu riittää vaihtamaan kuvan, ei tarvitse vetää puoleenväliin.
  function settle(e) {
    const x = e.nativeEvent.contentOffset.x
    const vx = e.nativeEvent.velocity?.x ?? 0
    const dx = x - dragStart.current
    const from = Math.round(dragStart.current / width)
    let next = from
    // Suunta vedosta (nopeuden etumerkki vaihtelee alustoittain), riittää
    // 8 % leveydestä tai nopea sipaisu.
    const quick = Math.abs(vx) > 0.15 && Math.abs(dx) > 10
    if (dx > 0 && (dx > width * 0.08 || quick)) next = from + 1
    else if (dx < 0 && (-dx > width * 0.08 || quick)) next = from - 1
    next = Math.max(0, Math.min(items.length - 1, next))
    dragging.current = false
    lastInteraction.current = Date.now()
    goTo(next)
  }

  return (
    <View>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        ref={listRef}
        // Yksi kuva kerrallaan, seuraava ei pilkota reunasta (käyttäjän pyyntö 15.11.2026).
        decelerationRate="fast"
        onScrollBeginDrag={(e) => {
          dragging.current = true
          dragStart.current = e.nativeEvent.contentOffset.x
        }}
        onScrollEndDrag={settle}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: SIDE }}>
            <Pressable
              onPress={() => (item.url ? Linking.openURL(item.url) : onPress?.(item))}
              style={({ pressed }) => [styles.slide, { width: slideWidth }, pressed && { opacity: 0.9 }]}
              accessibilityRole="button"
              accessibilityLabel={item.title}
            >
              <View style={[StyleSheet.absoluteFill, { backgroundColor: item.color }]} />
              {item.image ? (
                <>
                  <Image source={{ uri: item.image }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                  {/* "Sponsoroitu" pienenä kuvan päällä valkoisella harmaalla pohjalla (17.12.2026). */}
                  {item.label ? (
                    <View style={styles.sponsorBadge}>
                      <Text style={styles.sponsorText}>{item.label}</Text>
                    </View>
                  ) : null}
                </>
              ) : item.logo && item.fill ? (
                // Ei ihan koko korttia (16.12.2026): kapea värireuna jää näkyviin.
                <Image source={{ uri: item.logo }} style={styles.fillImage} resizeMode="cover" />
              ) : item.logo ? (
                // Kumppanin logo on pieni kuva: venytettynä koko korttiin se oli
                // epätarkka (16.12.2026), joten se näytetään kokonaan keskellä
                // valkoisella pohjalla.
                // Värikortti (16.12.2026): logo valkoisessa laatassa keskellä.
                <View style={styles.partnerTile}>
                  <Image source={{ uri: item.logo }} style={styles.partnerLogo} resizeMode="contain" />
                </View>
              ) : item.hero ? (
                <View style={styles.heroWrap}>
                  <Text style={styles.heroNote}>{item.heroNote}</Text>
                  <Text style={styles.hero}>{item.hero}</Text>
                </View>
              ) : (
                <View style={styles.logoCircle}>
                  <BidropLogo size={22} />
                </View>
              )}
            </Pressable>
            {/* Teksti ei saa katketa (16.12.2026): rivittyy tarvittaessa. */}
            {/* Tyyliä tekstiin (16.12.2026): pieni punainen yläotsikko ja
                otsikon perään brändin punainen piste. */}
            {item.label && !item.image ? <Text style={styles.label}>{item.label.toUpperCase()}</Text> : null}
            <Text style={[styles.title, item.label && !item.image && { marginTop: 4 }]}>
              {item.title}
              <Text style={styles.titleDot}>.</Text>
            </Text>
            <Text style={styles.description}>
              {item.description}
            </Text>
            {/* Mustat napit poistettu bannereiden alta (käyttäjä 17.12.2026):
                kuvan painallus avaa ravintolan. */}
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  slide: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: '#ececea',
  },
  fillImage: { width: '60%', height: '56%', borderRadius: 10 },
  sponsorBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(30,30,28,0.55)',
  },
  sponsorText: { fontFamily: fonts.medium, fontSize: 11, color: '#f2f2f0' },
  partnerTile: {
    overflow: 'hidden',
    width: '58%',
    height: '66%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#ffffff',
  },
  partnerLogo: { width: '86%', height: '86%' },
  heroWrap: { alignItems: 'center' },
  heroNote: { fontFamily: fonts.headingBold, fontSize: 16, color: 'rgba(255,255,255,0.8)' },
  hero: { fontFamily: fonts.headingBold, fontSize: 64, lineHeight: 72, letterSpacing: -2, color: '#ffffff' },
  logoCircle: {
    overflow: 'hidden',
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 64,
    backgroundColor: '#ffffff',
  },
  label: { marginTop: 14, fontFamily: fonts.bold, fontSize: 11.5, letterSpacing: 1.2, color: colors.orange },
  titleDot: { color: colors.orange },
  title: { marginTop: 14, fontFamily: fonts.headingBold, fontSize: 20.5, lineHeight: 26, letterSpacing: -0.4, color: colors.black },
  description: { marginTop: 2, fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 20, color: colors.textMuted },
  button: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    marginTop: 14,
    borderRadius: 23,
    backgroundColor: colors.black,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.headingBold, fontSize: 16, letterSpacing: -0.2, color: '#ffffff' },
})
