import { ChevronRight } from 'lucide-react'
import './OfferBanner.css'

// Banneri pillerien alla (käyttäjä 1.1.2027): asiakas ehdottaa itse toimituksen hinnan.
// Painallus avaa lyhyen ohjeen (Home.jsx, how-sheet).
// Kuva: Pexels 4008586 (ilmainen myös kaupalliseen käyttöön), puhelimen näytölle vaihdettu
// Bidropin näkymä ja Unsplashin vapaat ruokakuvat (lib/categories.js).
const IMAGE = '/tarjous-banneri.webp'

export default function OfferBanner({ onOpen }) {
  return (
    <button type="button" className="offer-banner" aria-haspopup="dialog" onClick={onOpen}>
      <img src={IMAGE} alt="" />
      <span className="offer-banner__text">
        <strong>Tee oma tarjouksesi</strong>
        <span>Ehdota itse toimituksen hinta.</span>
        <span className="offer-banner__link">
          Näin se toimii
          <ChevronRight size={15} strokeWidth={2.6} aria-hidden="true" />
        </span>
      </span>
    </button>
  )
}
