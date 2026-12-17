import { useState } from 'react'
import { FlatList, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { ArrowRight } from 'lucide-react-native'
import RestaurantCard from './RestaurantCard'
import BidropLogo from './BidropLogo'
import { colors, fonts } from '../theme'

const GAP = 12
const SIDE = 16

// Otsikko oranssilla pisteellä kuten verkkosivulla ("Aivan nurkan takana.").
export function SectionTitle({ title, style, dot = true }) {
  return (
    <Text style={[styles.title, style]} accessibilityRole="header">
      {title}
      {dot ? <Text style={styles.dot}>.</Text> : null}
    </Text>
  )
}

function ArrowButton({ onPress, light = false }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.arrow, light && styles.arrowLight, pressed && styles.arrowPressed]}
      accessibilityRole="button"
      accessibilityLabel="Näytä kaikki"
    >
      <ArrowRight size={17} strokeWidth={2.4} color={light ? colors.black : colors.orange} />
    </Pressable>
  )
}

function CardRail({ items, cardWidth, onOpen, inset = SIDE, large = false, height, tinted = false }) {
  return (
    <FlatList
      horizontal
      style={height ? { height } : undefined}
      data={items}
      keyExtractor={(item) => String(item.id ?? item.name)}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: inset, gap: GAP }}
      // Jokainen pyyhkäisy siirtää tasan yhden kortin ja pysähtyy kortin reunaan
      // (käyttäjä 14.12.2026: yksi kortti / pyyhkäisy, kuten App Store).
      snapToInterval={cardWidth + GAP}
      snapToAlignment="start"
      disableIntervalMomentum
      decelerationRate="fast"
      renderItem={({ item }) => (
        <RestaurantCard
          restaurant={item}
          width={cardWidth}
          large={large}
          tinted={tinted}
          onPress={item.isPlaceholder ? undefined : () => onOpen(item)}
        />
      )}
    />
  )
}

// Tavallinen rivi: otsikko, nuolinappi ja vaakaan vierivät kortit.
export function HomeRow({ section, onOpen, onSeeAll, first = false }) {
  const { width } = useWindowDimensions()
  // Hieman pienemmät kortit (käyttäjä 14.12.2026: 0,651 liian iso, 0,5 liian pieni, 0,58 hitusen kapea).
  const cardWidth = Math.round(width * 0.61)
  return (
    <View style={[styles.row, first && styles.rowFirst]}>
      <View style={styles.rowHead}>
        <View style={styles.rowTitle}>
          <SectionTitle title={section.title} />
          {section.subtitle ? <Text style={styles.subtitle}>{section.subtitle}</Text> : null}
        </View>
        {/* Yksinkertainen harmaa nuoli kuten webissä (käyttäjä 15.12.2026). */}
        <ArrowButton onPress={onSeeAll} light />
      </View>
      <CardRail items={section.items} cardWidth={cardWidth} onOpen={onOpen} />
    </View>
  )
}

// Persikkaraita Bidrop-logolla (Kovimmat tarjoukset / Ilmaiset kuljetukset):
// tausta näytön reunasta reunaan ilman laatikkoa (käyttäjän pyyntö 15.11.2026).
export function DealPanel({ section, onOpen, onSeeAll }) {
  const { width } = useWindowDimensions()
  const panelWidth = width
  // Myös Ilmaiset kuljetukset samalla tyylillä kuin Kovimmat tarjoukset
  // (käyttäjä 16.12.2026): valkoinen osio, vaaleanpunaiset Wolt-kortit.
  const isDeals = true
  // Pienemmät tarjouskortit (käyttäjä 16.12.2026).
  const cardWidth = Math.round((width - SIDE * 2) * (isDeals ? 0.68 : 0.8))
  // Taustan koko mitataan paneelista: puhelimella prosenttikokoinen Svg
  // laskettiin ennen paneelin lopullista korkeutta, jolloin persikkatausta jäi
  // lyhyeksi ja "Katso kaikki tarjoukset" näytti katkeavan (15.11.2026).
  const [panelHeight, setPanelHeight] = useState(0)
  return (
    <View
      style={[styles.panel, isDeals && styles.panelPlain, { width: panelWidth }]}
      onLayout={(e) => setPanelHeight(Math.ceil(e.nativeEvent.layout.height))}
    >
      {/* Kovimmat tarjoukset ilman punaista taustaa; kortit ovat itse
          vaaleanpunaisia kortteja (käyttäjä 16.12.2026). */}
      {isDeals ? null : (
      <Svg
        style={[StyleSheet.absoluteFill, { height: panelHeight }]}
        width={panelWidth}
        height={panelHeight}
        viewBox={`0 0 ${panelWidth} ${panelHeight || 1}`}
        preserveAspectRatio="none"
      >
        <Defs>
          {/* Sama liukuväri kuin webissä: 160deg #ffd2d4 -> #ff9fa4 (14.12.2026). */}
          <LinearGradient id={`panel-${section.key}`} x1="0.33" y1="0" x2="0.67" y2="1">
            <Stop offset="0" stopColor="#ffd2d4" />
            <Stop offset="1" stopColor="#ff9fa4" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={panelWidth} height={panelHeight} fill={`url(#panel-${section.key})`} />
      </Svg>
      )}
      <View style={styles.panelHead}>
        <View style={{ flexShrink: 1 }}>
          {/* Logon B samaan linjaan otsikon kanssa (14.12.2026): puhelimella logo alkaa
              reunasta (polku x = 0), web-käännöksessä piirtyy n. 5,6 px oikealle. */}
          {/* Bidrop-logo poistettu Kovimmista tarjouksista (käyttäjä 16.12.2026). */}
          {isDeals ? null : <BidropLogo size={14} style={{ marginLeft: Platform.OS === 'web' ? -5.6 : 0 }} />}
          <SectionTitle title={section.title} style={isDeals ? undefined : styles.panelTitle} />
          {section.subtitle ? <Text style={[styles.subtitle, styles.panelSubtitle]}>{section.subtitle}</Text> : null}
        </View>
        {/* Nuoli kaikissa paneeleissa kuten webissä; Katso kaikki tarjoukset -nappi poistettu (14.12.2026). */}
        <ArrowButton onPress={onSeeAll} light />
      </View>
      <CardRail
        items={section.items}
        cardWidth={cardWidth}
        onOpen={onOpen}
        inset={SIDE}
        large
        tinted={isDeals}
        // Korkeus = kuva + nimi + tietorivi + tarjouspilleri kortin alla (16.12.2026),
        // kortin sisämarginaali lisäksi.
        height={Math.ceil(cardWidth / 1.75) + 72 + (isDeals ? 22 : 0)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // Ohut jakoviiva rivien välissä kuten webissä (#ececea, 14.12.2026).
  // Vähemmän tyhjää viivan ympärillä (käyttäjä 16.12.2026: ennen 22 + 24).
  row: { marginTop: 14, paddingTop: 16, borderTopWidth: 2, borderTopColor: '#ececea' },
  // Ensimmäinen rivi yhtä lähellä kategorioita kuin webissä (n. 21 px), ei viivaa.
  rowFirst: { marginTop: 12, paddingTop: 0, borderTopWidth: 0 },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: SIDE,
    marginBottom: 15,
  },
  title: { fontFamily: fonts.headingBold, fontSize: 20.5, lineHeight: 26, letterSpacing: -0.4, color: '#2a1b12' },
  rowTitle: { flexShrink: 1 },
  // Harmaa alaotsikko otsikon alla (käyttäjä 15.12.2026).
  subtitle: { marginTop: 1, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 18, color: colors.textMuted },
  panelSubtitle: { color: '#6b3a3d' },
  // Isompi piste otsikon perässä (käyttäjä 14.12.2026).
  dot: { color: colors.orange, fontFamily: fonts.heading, fontSize: 28 },
  arrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.orangeSoft,
  },
  // Tarjouspaneelin nuoli kuten webissä: vaaleanharmaa pohja, musta nuoli.
  arrowLight: { backgroundColor: '#f4f4f2' },
  arrowPressed: { opacity: 0.7 },
  panel: {
    marginTop: 30,
    paddingTop: 26,
    paddingBottom: 20,
  },
  // Valkoinen tarjousosio: jakoviiva kuten tavallisissa riveissä.
  panelPlain: { marginTop: 14, paddingTop: 16, paddingBottom: 4, borderTopWidth: 2, borderTopColor: '#ececea' },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: SIDE,
    marginBottom: 16,
  },
  panelTitle: { marginTop: 5, fontSize: 22.5, lineHeight: 28 },
})
