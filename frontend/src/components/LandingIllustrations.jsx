// Yleissivun omat tasaiset ruokakuvitukset (13.12.2026): isot piirrokset
// punaisen yläosan reunoilla, osin ruudun ulkopuolella. Kaikki muodot piirretty
// tähän itse - ei kopioitu mistään. Varjo = sama muoto tummempana, siirrettynä.
const SHADOW = '#ecebe7'

function Pizza() {
  const pepperoni = [
    [120, 95], [190, 80], [245, 135], [95, 170], [170, 160], [235, 215], [130, 240], [200, 270], [75, 245],
  ]
  return (
    <svg viewBox="0 0 340 340" className="landing-art landing-art--pizza" aria-hidden="true">
      <circle cx="178" cy="182" r="150" fill={SHADOW} />
      <circle cx="165" cy="168" r="150" fill="#e9a249" />
      <circle cx="165" cy="168" r="128" fill="#ffd36a" />
      {/* Kastikeläiskät juuston alta. */}
      <path d="M70 120c20-10 30 8 48 2s30-22 46-10M230 230c-14 12-30 2-44 10" stroke="#f2a33a" strokeWidth="10" strokeLinecap="round" fill="none" />
      {pepperoni.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="19" fill="#c8302b" />
          <circle cx={x - 6} cy={y - 4} r="3" fill="#8f1d1a" />
          <circle cx={x + 6} cy={y + 5} r="2.5" fill="#8f1d1a" />
        </g>
      ))}
      {/* Basilika. */}
      <path d="M150 120c10-14 28-14 34 0-12 10-24 8-34 0Z" fill="#2f9e4f" />
      <path d="M215 175c14-6 26 2 24 16-14 2-22-4-24-16Z" fill="#2f9e4f" />
      <path d="M110 205c4-14 18-20 30-12-6 12-16 16-30 12Z" fill="#2f9e4f" />
      {/* Leikkuuviivat. */}
      <path d="M165 40v256M37 168h256M75 78l180 180M255 78 75 258" stroke="#e9a249" strokeWidth="3" opacity="0.55" />
    </svg>
  )
}

function Burger() {
  return (
    <svg viewBox="0 0 320 280" className="landing-art landing-art--burger" aria-hidden="true">
      <g transform="translate(12 12)" fill={SHADOW}>
        <path d="M30 120C30 50 90 20 150 20s120 30 120 100Z" />
        <rect x="20" y="118" width="260" height="120" rx="30" />
      </g>
      {/* Yläsämpylä. */}
      <path d="M30 120C30 50 90 20 150 20s120 30 120 100Z" fill="#eaa047" />
      <path d="M48 112c4-40 44-70 102-70" stroke="#f5bd6a" strokeWidth="10" strokeLinecap="round" fill="none" />
      {[[100, 60], [150, 48], [200, 62], [125, 85], [180, 88], [230, 95], [75, 95]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="7" ry="4" fill="#fff6dc" transform={`rotate(-20 ${x} ${y})`} />
      ))}
      {/* Salaatti. */}
      <path d="M22 128c14-12 24 8 38-2s24 10 38 0 24 10 38 0 24 10 38 0 24 10 38 0 24 10 38 0 20 4 30 0v18H22Z" fill="#53b84f" />
      {/* Juusto. */}
      <path d="M26 142h252l-20 10-14 26-16-26H120l-14 30-16-30H26Z" fill="#ffcc3d" />
      {/* Pihvi. */}
      <rect x="20" y="150" width="262" height="44" rx="22" fill="#6b3a1f" />
      <path d="M50 165h60M140 176h70M226 164h30" stroke="#8a4f2b" strokeWidth="6" strokeLinecap="round" />
      {/* Alasämpylä. */}
      <path d="M28 200h246v14c0 16-14 30-30 30H58c-16 0-30-14-30-30Z" fill="#eaa047" />
    </svg>
  )
}

function Fries() {
  const sticks = [[70, 18, -8], [96, 6, -3], [122, 0, 2], [148, 8, 6], [172, 16, 10], [84, 30, -12], [160, 30, 12]]
  return (
    <svg viewBox="0 0 240 300" className="landing-art landing-art--fries" aria-hidden="true">
      <path d="M44 122h164l-22 170H66Z" fill={SHADOW} transform="translate(12 10)" />
      {sticks.map(([x, y, r]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="20" height="150" rx="5" fill="#ffd15c" transform={`rotate(${r} ${x + 10} ${y + 150})`} />
      ))}
      {/* Rasia: Bidropin punainen, valkoinen raita. */}
      <path d="M44 122h164l-22 170H66Z" fill="#e3262f" />
      <path d="M48 150h156l-4 30H52Z" fill="#ffffff" />
      <path d="M44 122c26 26 56 26 82 0 26 26 56 26 82 0" fill="none" stroke="#c41d26" strokeWidth="6" />
    </svg>
  )
}

function Noodles() {
  return (
    <svg viewBox="0 0 360 360" className="landing-art landing-art--noodles" aria-hidden="true">
      <circle cx="194" cy="194" r="150" fill={SHADOW} />
      <circle cx="180" cy="180" r="150" fill="#f3f1ec" />
      <circle cx="180" cy="180" r="150" fill="none" stroke="#2f6fd6" strokeWidth="6" strokeDasharray="14 10" opacity="0.5" />
      <circle cx="180" cy="180" r="122" fill="#f08a3c" />
      {/* Nuudelit. */}
      <path d="M90 170c30-30 60 30 90 0s60 30 90 0M84 200c30-30 60 30 90 0s60 30 90 0M100 140c26-26 52 26 78 0s52 26 78 0M110 230c24-24 48 24 72 0s48 24 72 0" stroke="#ffd774" strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* Kananmuna puolikkaat. */}
      <ellipse cx="135" cy="120" rx="30" ry="24" fill="#fff" />
      <circle cx="135" cy="120" r="13" fill="#ffb21f" />
      <ellipse cx="230" cy="245" rx="30" ry="24" fill="#fff" />
      <circle cx="230" cy="245" r="13" fill="#ffb21f" />
      {/* Kevätsipuli. */}
      {[[220, 110], [240, 130], [120, 250], [150, 265], [200, 150]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#3cae55" stroke="#2a8a40" strokeWidth="3" />
      ))}
      {/* Puikot. */}
      <rect x="250" y="-10" width="14" height="230" rx="7" fill="#1b1b1b" transform="rotate(30 257 105)" />
      <rect x="276" y="0" width="14" height="230" rx="7" fill="#3a2a20" transform="rotate(34 283 115)" />
    </svg>
  )
}

// Punaiset pisteet taustalla, kuin logon i:n piste (13.12.2026). [x %, y %, koko px]
const DOTS = [
  [24, 18, 14], [19, 62, 18], [36, 82, 10], [8, 52, 9], [27, 92, 7],
  [70, 16, 10], [78, 40, 16], [66, 74, 8], [88, 58, 9], [74, 90, 12],
  [56, 88, 9], [92, 30, 7], [12, 34, 7],
]

export default function LandingIllustrations() {
  return (
    <div className="landing-illus" aria-hidden="true">
      {DOTS.map(([x, y, size]) => (
        <span key={`${x}-${y}`} className="landing-dot" style={{ left: `${x}%`, top: `${y}%`, width: size, height: size }} />
      ))}
      <Pizza />
      <Fries />
      <Burger />
      <Noodles />
    </div>
  )
}
