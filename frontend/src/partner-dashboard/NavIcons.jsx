// Valikon omat kuvakkeet (käyttäjä 12.12.2026: "iconit ok mutta ei AI"):
// täytetyt, pyöristetyt muodot ohuiden viivakuvakkeiden sijaan.
function Svg({ children, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {children}
    </svg>
  )
}

// Kuitti, jossa tekstirivit on leikattu muotoon.
export function OrdersIcon() {
  return (
    <Svg>
      <path
        fillRule="evenodd"
        d="M6 2.5h12A1.5 1.5 0 0 1 19.5 4v17.2a.6.6 0 0 1-.95.49L16.5 20.2l-2.25 1.6a.6.6 0 0 1-.7 0L12 20.7l-1.55 1.1a.6.6 0 0 1-.7 0L7.5 20.2l-2.05 1.49a.6.6 0 0 1-.95-.49V4A1.5 1.5 0 0 1 6 2.5ZM8 7.25v1.5h8v-1.5H8Zm0 3.75v1.5h8V11H8Zm0 3.75v1.5h5v-1.5H8Z"
      />
    </Svg>
  )
}

// Tarjoilukupu.
export function MenuIcon() {
  return (
    <Svg>
      <path d="M12 4a1.5 1.5 0 0 1 1.5 1.5v.08A8 8 0 0 1 20 13.5V15H4v-1.5a8 8 0 0 1 6.5-7.92V5.5A1.5 1.5 0 0 1 12 4Z" />
      <path d="M3 16.5h18a1 1 0 0 1 1 1v.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18v-.5a1 1 0 0 1 1-1Z" />
    </Svg>
  )
}

// Kolme pylvästä.
export function ReportsIcon() {
  return (
    <Svg>
      <rect x="3.5" y="12" width="4.5" height="8.5" rx="1.6" />
      <rect x="9.75" y="3.5" width="4.5" height="17" rx="1.6" />
      <rect x="16" y="8" width="4.5" height="12.5" rx="1.6" />
    </Svg>
  )
}

// Pyöristetty tähti.
// Megafoni (Markkinointi), täytetty kuten muut.
export function MarketingIcon() {
  return (
    <Svg>
      <path d="M18 4.2a1 1 0 0 1 1.5.86v13.88a1 1 0 0 1-1.5.86L12.4 16.5H7.5A3.5 3.5 0 0 1 4 13v-2a3.5 3.5 0 0 1 3.5-3.5h4.9Z" />
      <path d="M8 17.5h3.2l.9 2.9a1.2 1.2 0 0 1-1.15 1.6H9.8a1.2 1.2 0 0 1-1.13-.8Z" />
      <path d="M21 10.2a1 1 0 0 1 1 1v1.6a1 1 0 1 1-2 0v-1.6a1 1 0 0 1 1-1Z" />
    </Svg>
  )
}

export function ReviewsIcon() {
  return (
    <Svg>
      <path d="M11.1 3.3a1 1 0 0 1 1.8 0l2.2 4.6 5 .7a1 1 0 0 1 .56 1.7l-3.62 3.53.86 4.98a1 1 0 0 1-1.45 1.05L12 17.5l-4.45 2.36a1 1 0 0 1-1.45-1.05l.86-4.98L3.34 10.3a1 1 0 0 1 .56-1.7l5-.7Z" />
    </Svg>
  )
}

// Kaksi liukusäädintä.
export function SettingsIcon() {
  return (
    <Svg>
      <rect x="3" y="6" width="18" height="2.2" rx="1.1" />
      <rect x="3" y="15.8" width="18" height="2.2" rx="1.1" />
      <circle cx="15.5" cy="7.1" r="3" />
      <circle cx="8.5" cy="16.9" r="3" />
    </Svg>
  )
}

// ── Yläpalkin ja tilavalikon kuvakkeet samaan tyyliin (12.12.2026) ──────

// Kaiutin ja kaksi ääniaaltoa.
export function SoundOnIcon({ size = 19 }) {
  return (
    <Svg size={size}>
      <path d="M11 4.6a1 1 0 0 1 1.6.8v13.2a1 1 0 0 1-1.6.8L6.7 16H4.5A1.5 1.5 0 0 1 3 14.5v-5A1.5 1.5 0 0 1 4.5 8h2.2L11 4.6Z" />
      <path d="M15.3 8.4a1 1 0 0 1 1.4.1 5.4 5.4 0 0 1 0 7 1 1 0 1 1-1.5-1.3 3.4 3.4 0 0 0 0-4.4 1 1 0 0 1 .1-1.4Z" />
      <path d="M18 5.6a1 1 0 0 1 1.4 0 9.4 9.4 0 0 1 0 12.8 1 1 0 0 1-1.5-1.3 7.4 7.4 0 0 0 0-10.2 1 1 0 0 1 .1-1.3Z" />
    </Svg>
  )
}

// Kaiutin ja rasti.
export function SoundOffIcon({ size = 19 }) {
  return (
    <Svg size={size}>
      <path d="M11 4.6a1 1 0 0 1 1.6.8v13.2a1 1 0 0 1-1.6.8L6.7 16H4.5A1.5 1.5 0 0 1 3 14.5v-5A1.5 1.5 0 0 1 4.5 8h2.2L11 4.6Z" />
      <path d="M15.3 9.3a1 1 0 0 1 1.4 0l1.3 1.3 1.3-1.3a1 1 0 1 1 1.4 1.4L19.4 12l1.3 1.3a1 1 0 0 1-1.4 1.4L18 13.4l-1.3 1.3a1 1 0 0 1-1.4-1.4l1.3-1.3-1.3-1.3a1 1 0 0 1 0-1.4Z" />
    </Svg>
  )
}

// Pieni täytetty kolmio alaspäin (avautuva valikko).
export function CaretIcon({ size = 14 }) {
  return (
    <Svg size={size}>
      <path d="M6.6 9h10.8a1 1 0 0 1 .75 1.66l-5.4 6.1a1 1 0 0 1-1.5 0l-5.4-6.1A1 1 0 0 1 6.6 9Z" />
    </Svg>
  )
}

export function PlayIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M8 4.9a1 1 0 0 1 1.5-.86l10 6.1a1 1 0 0 1 0 1.72l-10 6.1A1 1 0 0 1 8 17.1V4.9Z" />
    </Svg>
  )
}

export function PauseIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="6" y="4.5" width="4.5" height="15" rx="1.4" />
      <rect x="13.5" y="4.5" width="4.5" height="15" rx="1.4" />
    </Svg>
  )
}

// Pysäytysneliö (suljettu toistaiseksi).
export function PowerIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <rect x="5" y="5" width="14" height="14" rx="3" />
    </Svg>
  )
}

// Hampurilaisvalikko: kolme pyöristettyä palkkia.
export function BurgerIcon({ size = 22 }) {
  return (
    <Svg size={size}>
      <rect x="3.5" y="5.5" width="17" height="2.4" rx="1.2" />
      <rect x="3.5" y="10.8" width="17" height="2.4" rx="1.2" />
      <rect x="3.5" y="16.1" width="11" height="2.4" rx="1.2" />
    </Svg>
  )
}

// Sulje: täytetty rasti.
export function CloseIcon({ size = 20 }) {
  return (
    <Svg size={size}>
      <path d="M6.3 4.9a1 1 0 0 0-1.4 1.4l5.7 5.7-5.7 5.7a1 1 0 1 0 1.4 1.4l5.7-5.7 5.7 5.7a1 1 0 0 0 1.4-1.4L13.4 12l5.7-5.7a1 1 0 0 0-1.4-1.4L12 10.6 6.3 4.9Z" />
    </Svg>
  )
}

// Liekki (kiire).
export function FlameIcon({ size = 16 }) {
  return (
    <Svg size={size}>
      <path d="M12.6 2.6a.8.8 0 0 0-1.3.5c-.3 2.3-1.6 3.8-3 5.3C6.9 9.9 5.5 11.5 5.5 14a6.5 6.5 0 0 0 13 0c0-2.2-1-3.9-2.2-5.2a.6.6 0 0 0-1 .4c-.1 1-.6 1.9-1.4 2.3.4-3.4-.6-6.5-1.3-8.9Z" />
    </Svg>
  )
}

// Ovi ja nuoli ulos.
export function SignOutIcon({ size = 17 }) {
  return (
    <Svg size={size}>
      <path d="M5.5 3h6A1.5 1.5 0 0 1 13 4.5V7h-2V5H6v14h5v-2h2v2.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 4 19.5v-15A1.5 1.5 0 0 1 5.5 3Z" />
      <path d="M16.3 7.8a1 1 0 0 1 1.4 0l3.5 3.5a1 1 0 0 1 0 1.4l-3.5 3.5a1 1 0 0 1-1.4-1.4l1.8-1.8H10a1 1 0 1 1 0-2h8.1l-1.8-1.8a1 1 0 0 1 0-1.4Z" />
    </Svg>
  )
}
