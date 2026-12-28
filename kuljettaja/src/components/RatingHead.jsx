import { ratingOf } from '../lib/reviews'
import SumHead from './SumHead'

// Keskiarvo isona sivun alkuun, kuten summa Ansioissa. Ei mitään ennen ensimmäistä arvostelua.
export default function RatingHead({ courier }) {
  const rating = ratingOf(courier)
  if (!rating) return null
  return <SumHead label="Keskiarvo" value={`${rating.average} ★`} note={rating.count === 1 ? '1 arvostelu' : `${rating.count} arvostelua`} />
}
