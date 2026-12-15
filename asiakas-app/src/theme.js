// Bidropin värit samoina kuin verkkosivulla (frontend/src/index.css) ja
// kuljettajasovelluksessa, jotta asiakassovellus näyttää samalta brändiltä.
export const colors = {
  black: '#14150f',
  // Bidropin punainen kuten verkkosivulla (--delivo-orange #e3262f, 14.12.2026).
  orange: '#e3262f',
  orangeDark: '#c41d26',
  orangeSoft: '#fde8e9',
  surface: '#ffffff',
  textMuted: '#6c7066',
  open: '#2fae4e',
  danger: '#e0455b',
  // Tarjouspillerit: sama punainen kuin verkkosivulla (sovellus kuten web 15.11.2026).
  offerRed: '#e3262f',
  // Neutraalit harmaat pinnoille, reunoille ja painalluksille - ei verkkosivun
  // kellertäviä surface-muted- ja border-sävyjä (käyttäjä halusi valkoista ja
  // harmaata, ei kellertävää).
  gray50: '#f6f7f9',
  gray100: '#f1f2f4',
  gray200: '#e6e8ec',
  gray400: '#b4b8bf',
}

// Fontit samat kuin verkkosivulla: otsikot ja logo Space Grotesk, muu teksti
// Inter (ladataan app/_layout.jsx:ssä). Jokainen paino on oma fonttinsa, joten
// näiden kanssa ei käytetä fontWeight-arvoa - Android vaihtaisi silloin
// järjestelmäfonttiin.
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displaySemibold: 'SpaceGrotesk_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // Isot otsikot kuten verkkosivulla nykyään (Bricolage Grotesque, 15.11.2026).
  heading: 'BricolageGrotesque_800ExtraBold',
  headingBold: 'BricolageGrotesque_700Bold',
  // Tuotteiden nimet ja hinnat pyöreällä Nunitolla kuten verkkosivulla (15.12.2026).
  product: 'Nunito_800ExtraBold',
  productPrice: 'Nunito_700Bold',
}
