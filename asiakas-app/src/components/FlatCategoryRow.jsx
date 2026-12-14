import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { FLAT_CATEGORY_TILES } from '../../../frontend/src/lib/flatCategories'
import { imageUri } from '../lib/restaurants'
import { colors, fonts } from '../theme'

// Ruokakategoriat etusivulla ketjulogojen tilalla (käyttäjä 14.12.2026): samat
// flätit kuvakkeet ja järjestys kuin verkkosivun /ravintolat-rivissä
// (frontend/src/lib/flatCategories.js), ei laatikoita, nimi kuvakkeen alla.
// Painallus avaa kategoriasivun (app/kategoria.jsx) kuten verkkosivulla.
// Hieman pienempi ja pehmeä varjo alla kuten webissä (käyttäjä 14.12.2026).
const ICON = 52
const SHADOW_W = Math.round(ICON * 0.72)
const SHADOW_H = 8

function IconShadow() {
  return (
    <Svg width={SHADOW_W} height={SHADOW_H} style={styles.shadow} pointerEvents="none">
      <Defs>
        <RadialGradient id="catShadow" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#000" stopOpacity="0.18" />
          <Stop offset="1" stopColor="#000" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx={SHADOW_W / 2} cy={SHADOW_H / 2} rx={SHADOW_W / 2} ry={SHADOW_H / 2} fill="url(#catShadow)" />
    </Svg>
  )
}

const TILES = FLAT_CATEGORY_TILES.map((tile) => ({
  ...tile,
  query: tile.category ?? new URLSearchParams(tile.href.split('?')[1] ?? '').get('q') ?? tile.label,
  uri: imageUri(tile.icon),
}))

export default function FlatCategoryRow({ onSelect }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {TILES.map((tile) => (
        <Pressable
          key={tile.label}
          onPress={() => onSelect?.(tile.query, tile.label)}
          style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={tile.label}
        >
          <View style={styles.art}>
            <IconShadow />
            <Image
              source={{ uri: tile.uri }}
              style={{ width: ICON * (tile.scale ?? 1), height: ICON * (tile.scale ?? 1) }}
              resizeMode="contain"
            />
          </View>
          <Text style={[styles.label, tile.query === 'Ilmainen kuljetus' && styles.free]} numberOfLines={1}>
            {tile.label}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    gap: 16,
  },
  tile: {
    alignItems: 'center',
    minWidth: 64,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
  art: {
    width: ICON,
    height: ICON + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadow: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
  },
  label: {
    marginTop: 4,
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.black,
  },
  // Ilmainen kuljetus punaisella, koska se on tarjous eikä ruokalaji (kuten webissä).
  free: {
    color: colors.orange,
  },
})
