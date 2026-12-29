import { LOGO_ACCENT_PATH, LOGO_HEIGHT, LOGO_LETTERS_PATH, LOGO_ORANGE, LOGO_VIEWBOX, LOGO_WIDTH } from './logoPaths.js'

// Sama sanamerkki kuin asiakkaiden sivulla (frontend/src/components/DelivoLogo.jsx).
export default function Logo() {
  return (
    <svg className="logo" viewBox={LOGO_VIEWBOX} style={{ aspectRatio: `${LOGO_WIDTH} / ${LOGO_HEIGHT}` }} role="img" aria-label="Bidrop">
      <path d={LOGO_LETTERS_PATH} fill="currentColor" />
      <path d={LOGO_ACCENT_PATH} fill={LOGO_ORANGE} />
    </svg>
  )
}
