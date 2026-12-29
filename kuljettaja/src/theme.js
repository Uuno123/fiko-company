// Samat värit ja fontti kuin verkkosivun puhelinnäkymissä. Punainen on vain
// logossa, otsikoiden pisteessä ja virheissä.
export const colors = {
  black: '#111111',
  red: '#e3262f',
  error: '#b3202a',
  // Merkki "Sopii matkaasi" ja valmis ruoka. orange: ruoka on vielä tekeillä.
  green: '#0e8043',
  orange: '#f08c00',
  white: '#ffffff',
  gray: '#6b6d68',
  // Nouto- ja asiakasnäkymän tummempi harmaa ja harmaa säädin, joka toimii silti (käyttäjä 30.12.2026).
  darkGray: '#595959',
  track: '#e4e4e1',
  icon: '#8b8d87',
  fill: '#f2f2f0',
  line: '#ececea',
  starOff: '#d6d6d2',
}

// Kaksi keikkaa yhtä aikaa: ensimmäisen ja toisen reitti ja merkit.
export const routeColors = [colors.black, '#1f5fe0']

// Jokainen paino on oma fonttinsa: ei fontWeight-arvoja näiden kanssa.
export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
}

// Samat tekstit monella sivulla. place: ravintola ja osoite, heading: väliotsikko,
// sum: sivun iso summa, row: rivin nimi, small: selite sen alla. big: keikan iso
// luku paneelissa, body: harmaa teksti.
export const texts = {
  place: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 27, letterSpacing: -0.4, color: colors.black },
  heading: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, letterSpacing: -0.4, color: colors.black },
  sum: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, letterSpacing: -1, color: colors.black },
  row: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3, color: colors.black },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gray },
  big: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 44, letterSpacing: -1.1, color: colors.black },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.gray },
  // Tummempi harmaa ravintolassa ja asiakkaan luona: näkyy myös ulkona (käyttäjä 30.12.2026).
  note: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: colors.darkGray },
  smallNote: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.darkGray },
}

export const GUTTER = 24

// Keikkapaneelin rivien tausta: ylin viiva näytön reunasta reunaan kuten sivuilla.
export const rowsBox = { marginHorizontal: -GUTTER, paddingHorizontal: GUTTER, borderTopWidth: 1, borderColor: colors.line }

// Kartan päällä kelluvien nappien varjo.
export const floating = {
  shadowColor: '#14150f',
  shadowOpacity: 0.14,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 5,
}
