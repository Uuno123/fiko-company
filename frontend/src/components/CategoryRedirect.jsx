import { Navigate, useParams } from 'react-router-dom'
import { CATEGORY_NAMES, CATEGORY_SHORT_LABELS, categorySlug } from '../lib/categories.js'
import { listPageHref } from '../lib/listPage.js'

// Kategoriasivu samaan malliin kuin muut listasivut (käyttäjä 11.12.2026):
// /kategoria/:slug ohjataan hakusivun listanäkymään, jossa on sama header,
// otsikko ja kortit. Haku löytää kategorian ravintolat (ja vähintään samat).
export default function CategoryRedirect() {
  const { slug } = useParams()
  const name = CATEGORY_NAMES.find((n) => categorySlug(n) === slug)
  if (!name) return <Navigate to="/ravintolat" replace />
  const title = CATEGORY_SHORT_LABELS[name] ?? name
  return <Navigate to={listPageHref(name, title)} replace />
}
