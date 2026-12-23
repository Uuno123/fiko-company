import { Link } from 'react-router-dom'
import { formatEta } from '../lib/delivery.js'
import './PosterCard.css'

// Ilmaiset kuljetukset -rivin julistekortti (käyttäjä 23.12.2026): pysty
// kuva (Canva 1414 × 2000 tai 900 × 1200), alla nimi ja aika. Ravintolat
// ilman omaa julistetta näyttävät tavallisen kuvansa pystyyn rajattuna.
const POSTERS = [
  { match: /^burger king/i, image: '/bk-juliste.jpg', bg: '#f4ebdc' },
]

export function posterFor(name = '') {
  return POSTERS.find((p) => p.match.test(name)) ?? null
}

function shortName(name = '') {
  return name.split(/\s+Kuopio\b/)[0] || name
}

function PosterCard({ restaurant, disabled }) {
  const { id, name, image_url: imageUrl, pickup_estimate_minutes: minutes } = restaurant
  const poster = posterFor(name)
  const eta = formatEta(minutes)
  const Wrapper = disabled ? 'div' : Link
  // Tekstit poistettu julisteiden alta (käyttäjä 23.12.2026): nimi ja aika
  // vain ruudunlukijalle.
  const label = [name, eta && `toimitusaika ${eta}`, 'toimitusmaksu 0,00 €'].filter(Boolean).join(', ')
  const wrapperProps = disabled ? { 'aria-disabled': true, 'aria-label': label } : { to: `/ravintola/${id}`, 'aria-label': label }
  return (
    <Wrapper className="poster-card" {...wrapperProps}>
      <span className="poster-card__media" style={poster?.bg ? { background: poster.bg } : undefined}>
        {(poster?.image || imageUrl) && (
          <img src={poster?.image || imageUrl} alt="" loading="lazy" className={poster ? '' : 'poster-card__img--photo'} />
        )}
        {/* Tummennus ja 0 € -teksti (käyttäjä 23.12.2026). */}
        <span className="poster-card__shade" aria-hidden="true" />
        <span className="poster-card__price" aria-hidden="true">
          {/* Ravintolan nimi ilman "Kuopio ..." -osaa (käyttäjä 23.12.2026). */}
          <strong>{shortName(name)}</strong>
          <small>Toimitusmaksu</small>0 €
        </span>
      </span>
    </Wrapper>
  )
}

export default PosterCard
