import { useSafeAreaInsets } from 'react-native-safe-area-context'

// Kelluva alapalkki on sisällön päällä irti alareunasta (käyttäjä 16.12.2026:
// "vielä vähän näkyy alta"). Välilehtien näkymät lisäävät tämän tilan
// listojen loppuun ja kiinteiden alanappien alle, jotta mikään ei jää piiloon.
export const TAB_BAR_HEIGHT = 66

export function useTabBarOffset() {
  const insets = useSafeAreaInsets()
  return Math.max(insets.bottom, 6) + 12
}

// Palkin yläreunasta näytön alareunaan + pieni väli.
export function useTabBarSpace() {
  return useTabBarOffset() + TAB_BAR_HEIGHT + 8
}
