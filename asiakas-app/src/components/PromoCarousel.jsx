import { useEffect, useRef } from 'react'
import { FlatList, Image, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { ArrowRight } from 'lucide-react-native'
import BidropLogo from './BidropLogo'
import { colors, fonts } from '../theme'

// Etusivun mainokset (käyttäjä 16.12.2026: "ei ravintoloita, vain mainoksia"):
// Bidropin omat kampanjat DoorDashin mainoskortin tyyliin. Koodit toimivat
// kassalla (Cart.jsx PROMO_CODES). action: mitä nappi avaa (ravintolat.jsx).
export const PROMO_ITEMS = [
  // Toisen yrityksen mainos käyttäjän antamalla logolla (16.12.2026).
  // Ensimmäinen on Prisman, toinen Liikku-kuntokeskuksen mainos; url avaa yrityksen sivun.
  {
    id: 'partner-1',
    color: '#ffd66b',
    logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRXH0oHyDV_WABxbC2aGIjHgYk9zSbJ3HHuvzxgo1SpiA&s',
    // Kuva täyttää koko kortin (käyttäjä 16.12.2026).
    fill: true,
    label: 'Mainos',
    title: 'Prisma Kuopio – kaikki saman katon alta',
    description: 'Ruoat, kodin tarvikkeet ja paljon muuta yhdellä käynnillä. Katso tämän viikon tarjoukset ja säästä arjen ostoksissa.',
    button: 'Katso tarjoukset',
    url: 'https://www.prisma.fi',
    action: null,
  },
  // Bidropin omat kortit (pelkkä logoympyrä) poistettu tyhjinä 16.12.2026.
  // Toinen mainos käyttäjän ensimmäisellä kuvaosoitteella (16.12.2026).
  {
    id: 'partner-2',
    color: '#a8d8ff',
    logo: 'https://media-r2.cylex.fi/companies/1416/4579/logo/logo60617912.jpg',
    label: 'Mainos',
    title: 'Liikku Kuopio – treenaa omalla tavallasi',
    description: 'Monipuolinen kuntosali, ryhmäliikuntatunnit ja rento tunnelma. Tule kokeilemaan ja aloita treeni jo tänään.',
    button: 'Tutustu',
    url: 'https://www.liikku.fi',
    action: null,
  },
  // Kolmas mainos: Finnair, käyttäjän antama kuva (16.12.2026).
  {
    id: 'partner-3',
    color: '#0b1560',
    logo: 'https://aivan.fi/wp-content/uploads/2026/01/Aivan_Design_Studio-News-Finnair_Identity-1.jpg',
    fill: true,
    label: 'Mainos',
    title: 'Finnair – lähde matkaan Kuopiosta',
    description: 'Lennot Kuopiosta Helsinkiin ja sieltä yli sataan kohteeseen maailmalla. Varaa seuraava matkasi helposti netissä.',
    button: 'Katso lennot',
    url: 'https://www.finnair.com',
    action: null,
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
              {item.logo && item.fill ? (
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
            {item.label ? <Text style={styles.label}>{item.label.toUpperCase()}</Text> : null}
            <Text style={[styles.title, item.label && { marginTop: 4 }]}>
              {item.title}
              <Text style={styles.titleDot}>.</Text>
            </Text>
            <Text style={styles.description}>
              {item.description}
            </Text>
            <Pressable
              onPress={() => (item.url ? Linking.openURL(item.url) : onPress?.(item))}
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
              accessibilityRole="button"
            >
              {/* Nappiin tyyliä (16.12.2026): musta nappi, valkoinen teksti ja punainen nuoli. */}
              <Text style={styles.buttonText}>{item.button}</Text>
              <ArrowRight size={18} color={colors.orange} strokeWidth={2.6} />
            </Pressable>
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
