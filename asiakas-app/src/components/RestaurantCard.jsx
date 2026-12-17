import { useRef } from 'react'
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { formatEta } from '../../../frontend/src/lib/delivery'
import { DELIVERY_BID } from '../../../frontend/src/lib/deliveryTime'
import { formatPrice } from '../../../frontend/src/lib/format'
import { formatStars } from '../../../frontend/src/lib/score'
import { offerBadge } from '../../../frontend/src/lib/offers'
import { formatDistance } from '../../../frontend/src/lib/distance'
import { ScoreSmiley } from './Smiley'
import { imageUri } from '../lib/restaurants'
import { colors, fonts } from '../theme'

const useNativeDriver = Platform.OS !== 'web'

// Kupongin ehdot sujuvammin (17.12.2026): "−30 % tilauksesta (max 7 €)" ->
// "Koko tilauksesta · max 7 €", ilman sulkeita.
function couponTerms(text) {
  const t = text
    .replace(/^−\d+\s*%\s*/, '')
    .replace(/\s*\((max [^)]+)\)/, ' · $1')
    .replace(/^tilauksesta/, 'koko tilauksesta')
  return t.replace(/^./, (c) => c.toUpperCase())
}

// Kuva häivytetään esiin latauduttuaan, jolloin kortit eivät välähdä.
export function FadeImage({ uri, style, resizeMode = 'cover' }) {
  const opacity = useRef(new Animated.Value(0)).current
  return (
    <Animated.Image
      source={{ uri }}
      style={[style, { opacity }]}
      resizeMode={resizeMode}
      onLoad={() => Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver }).start()}
    />
  )
}


// Ravintolakortti kuten verkkosivun Bidrop-kortti puhelimella (mitattu 390 px
// leveänä 14.12.2026): kuva 1,86:1 pyöristettynä 12 px, tarjouspilleri kuvan
// vasemmassa yläkulmassa, nimi Bricolage 700 ja arvio punaisella tähdellä
// oikealla, alla "Toimitusmaksu alk. 1,99 € · 20 min".
// large: tarjouspaneelien isompi kortti. showDistance: etäisyys tietorivillä.
// tinted: Woltin kaltainen kortti (Kovimmat tarjoukset, 16.12.2026): kuva
// reunasta reunaan ylhäällä, alaosa valkoisen sijaan vaaleanpunainen.
export default function RestaurantCard({ restaurant, width, onPress, large = false, imageAspect, showDistance = false, tinted = false }) {
  const { name, rating, free_delivery: freeDelivery, sponsored } = restaurant
  const eta = formatEta(restaurant.pickup_estimate_minutes)
  const badge = offerBadge(restaurant)
  const closed = restaurant.is_open === false
  const uri = imageUri(restaurant.image_url)
  const distance = showDistance && restaurant.distance_km != null ? formatDistance(restaurant.distance_km) : null

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [{ width }, tinted && styles.tinted, closed && styles.closed, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${name}, ${badge.text}` : name}
    >
      <View style={[styles.imageWrap, large && styles.imageLarge, tinted && styles.imageTinted, imageAspect && { aspectRatio: imageAspect }]}>
        {uri ? <FadeImage uri={uri} style={styles.image} /> : null}
      </View>

      <View style={[styles.heading, tinted && styles.textTinted]}>
        <Text style={[styles.name, large && styles.nameLarge]} numberOfLines={1}>
          {name}
        </Text>
        {sponsored ? <Text style={styles.sponsored}>Sponsoroitu</Text> : null}
        {rating != null ? (
          <View style={styles.score}>
            <Text style={styles.scoreText}>{formatStars(rating)}</Text>
            <ScoreSmiley rating={rating} size={12} />
          </View>
        ) : null}
      </View>

      <Text style={[styles.meta, tinted && styles.textTinted]} numberOfLines={1}>
        {freeDelivery ? (
          <>
            Toimitusmaksu <Text style={styles.free}>{formatPrice(0)}</Text>
          </>
        ) : (
          `Toimitusmaksu alk. ${formatPrice(DELIVERY_BID.minCents)}`
        )}
        {eta ? ` · ${eta}` : ''}
        {distance ? ` · ${distance}` : ''}
      </Text>

      {/* Tarjouspilleri kortin alla tietorivin jälkeen (käyttäjä 16.12.2026,
          ennen kuvan sisällä), DoorDashin tyylinen pilleri. */}
      {badge ? (
        // Kuponkikanta (käyttäjä 16.12.2026: "kokeile jotain out of the box"):
        // punainen kanta alennuksella, katkoviiva "repäisykohtana" ja ehdot
        // vaaleanpunaisella.
        <View style={[styles.offer, tinted && styles.offerTinted, tinted && styles.textTinted]}>
          <View style={styles.offerStub}>
            <Text style={styles.offerValue}>{badge.value.replace('%', ' %')}</Text>
          </View>
          {/* Repäisykohta: katkoviiva ja pyöreät lovet ylä- ja alareunassa kortin
              taustan värillä, jotta kuponki näyttää oikealta lipulta (17.12.2026). */}
          <View style={styles.offerTear}>
            <View style={[styles.notch, styles.notchTop, { backgroundColor: tinted ? TINT : '#ffffff' }]} />
            <View style={[styles.notch, styles.notchBottom, { backgroundColor: tinted ? TINT : '#ffffff' }]} />
          </View>
          <Text style={styles.offerText} numberOfLines={1}>
            {couponTerms(badge.text)}
          </Text>
        </View>
      ) : null}

    </Pressable>
  )
}

const TINT = '#ffc9cc'

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  tinted: { overflow: 'hidden', paddingBottom: 16, borderRadius: 14, backgroundColor: TINT },
  imageTinted: { borderRadius: 0 },
  // Enemmän tyhjää tilaa vaaleanpunaisessa osassa (17.12.2026).
  textTinted: { marginHorizontal: 16 },
  offerTinted: { backgroundColor: '#ffffff' },
  closed: { opacity: 0.5 },
  imageWrap: {
    aspectRatio: 1.86,
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#f1f3ec',
  },
  imageLarge: { aspectRatio: 1.75, borderRadius: 14 },
  image: { width: '100%', height: '100%' },
  offer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 6,
    overflow: 'hidden',
    borderRadius: 5,
    backgroundColor: '#ffeceb',
  },
  offerStub: { justifyContent: 'center', paddingHorizontal: 6, backgroundColor: colors.orange },
  offerValue: { fontFamily: fonts.headingBold, fontSize: 12, lineHeight: 16, color: '#ffffff' },
  // Katkoviiva kannan ja ehtojen välissä.
  offerTear: { width: 0, borderLeftWidth: 1.5, borderStyle: 'dashed', borderColor: '#ffffff', marginVertical: -1 },
  notch: { position: 'absolute', left: -5.75, width: 10, height: 10, borderRadius: 5 },
  notchTop: { top: -5 },
  notchBottom: { bottom: -5 },
  offerText: {
    flexShrink: 1,
    alignSelf: 'center',
    paddingHorizontal: 6,
    fontFamily: fonts.headingBold, // sama pyöreä fontti kuin kannassa (16.12.2026)
    fontSize: 11.5,
    lineHeight: 16,
    color: '#c41d26',
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  name: {
    flex: 1,
    fontFamily: fonts.headingBold,
    fontSize: 14.7,
    letterSpacing: -0.15,
    color: '#202125',
  },
  nameLarge: { fontSize: 16 },
  sponsored: { fontFamily: fonts.medium, fontSize: 10, color: colors.textMuted },
  score: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  scoreText: { fontFamily: fonts.bold, fontSize: 13, color: '#111111' },
  meta: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12.8, letterSpacing: 0.06, color: '#4a4d47' },
  // Ilmainen toimitus 0,00 € punaisella (käyttäjä 14.12.2026).
  free: { fontFamily: fonts.semibold, color: colors.orange },
})
