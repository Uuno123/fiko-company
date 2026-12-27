// Samat värit ja fontti kuin verkkosivun puhelinnäkymissä. Punainen on vain
// logossa, otsikoiden pisteessä ja virheissä.
export const colors = {
  black: '#111111',
  red: '#e3262f',
  error: '#b3202a',
  white: '#ffffff',
  gray: '#6b6d68',
  icon: '#8b8d87',
  fill: '#f2f2f0',
  line: '#ececea',
  starOff: '#d6d6d2',
}

// Jokainen paino on oma fonttinsa: ei fontWeight-arvoja näiden kanssa.
export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
}

export const GUTTER = 24

// Kartan päällä kelluvien nappien varjo.
export const floating = {
  shadowColor: '#14150f',
  shadowOpacity: 0.14,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 5,
}
