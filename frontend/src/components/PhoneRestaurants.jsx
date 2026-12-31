import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PhoneFilters from './PhoneFilters.jsx'
import PhoneRestaurantCard from './PhoneRestaurantCard.jsx'
import Skeleton from './Skeleton.jsx'
import { listPageHref } from '../lib/listPage.js'
import { offerBadge } from '../lib/offers.js'
import './PhoneRestaurants.css'

// Puhelimen etusivun ravintolat (käyttäjä 31.12.2026): kaikilla riveillä sama
// pieni kortti ja otsikko, lopuksi kaikki ravintolat kahdessa sarakkeessa.
const PAGE = 12
// Banneri tämän monennen rivin jälkeen (käyttäjä 31.12.2026).
const BANNER_AFTER = 2

// Aina sivun ensimmäinen kortti (käyttäjä 31.12.2026), myös suljettuna.
const isFirst = (r) => r.name.startsWith("McDonald's")
function pinFirst(items, restaurants) {
  const first = restaurants.find(isFirst)
  return first ? [first, ...items.filter((r) => !isFirst(r))] : items
}

// Entinen järjestys (käyttäjä 31.12.2026): tarjoukset ensimmäisen rivin jälkeen.
// Ensimmäisen rivin ravintolat jätetään pois, jotta sama kortti ei toistu heti.
function withOffers(groups, restaurants) {
  const [top, ...rest] = groups.filter((group) => group.items.length > 0)
  if (!top) return []
  const first = { ...top, items: pinFirst(top.items, restaurants) }
  const shown = new Set(first.items.map((r) => r.name))
  const items = restaurants.filter((r) => r.is_open !== false && !shown.has(r.name) && offerBadge(r)).slice(0, 12)
  const title = 'Tarjoukset juuri nyt'
  const offers = { key: 'offers', title, seeAllTo: listPageHref('Tarjoukset', title), items }
  return items.length > 0 ? [first, offers, ...rest] : [first, ...rest]
}

export default function PhoneRestaurants({ status, errorMessage, groups, restaurants, banner, onOpenFilters }) {
  const [shown, setShown] = useState(PAGE)
  // Avoimet ensin, sitten paras arvio.
  const all = useMemo(
    () =>
      pinFirst(
        [...restaurants].sort(
          (a, b) => Number(a.is_open === false) - Number(b.is_open === false) || (b.rating ?? 0) - (a.rating ?? 0),
        ),
        restaurants,
      ),
    [restaurants],
  )

  if (status === 'loading') return <Skeleton variant="rows" label="Haetaan ravintoloita" />
  if (status === 'error') {
    return <p className="state-message state-message--error">Ravintoloiden haku epäonnistui: {errorMessage}</p>
  }

  return (
    <div className="phone-rest">
      {withOffers(groups, restaurants).map((group, index) => (
        <Fragment key={group.key}>
          <section aria-label={group.title}>
            <div className="phone-rest__head">
              <h2>{group.title}</h2>
              {group.seeAllTo && (
                <Link to={group.seeAllTo} aria-label={`Näytä kaikki: ${group.title}`}>
                  <ArrowRight size={20} strokeWidth={2.2} aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="phone-rest__row">
              {group.items.map((r) => (
                <PhoneRestaurantCard key={r.id ?? r.name} restaurant={r} />
              ))}
            </div>
          </section>
          {index === BANNER_AFTER - 1 && banner}
        </Fragment>
      ))}
      {all.length > 0 && <PhoneFilters onOpen={onOpenFilters} />}
      {all.length > 0 && (
        <section aria-label="Kaikki ravintolat">
          <div className="phone-rest__head">
            <h2>Kaikki ravintolat</h2>
          </div>
          <div className="phone-rest__grid">
            {all.slice(0, shown).map((r) => (
              <PhoneRestaurantCard key={r.id ?? r.name} restaurant={r} />
            ))}
          </div>
          {shown < all.length && (
            <button type="button" className="phone-rest__more" onClick={() => setShown((n) => n + PAGE)}>
              Näytä lisää ({all.length - shown})
            </button>
          )}
        </section>
      )}
    </div>
  )
}
