import { useEffect, useState } from 'react'
import { useDashboardApi } from '../api.js'
import { useDashboard } from '../context.js'
import { ErrorNote, useConfirmTap } from '../ui.jsx'
import { euroInputToCents, formatPrice } from '../utils.js'
import RangeCalendar, { rangeDays } from '../RangeCalendar.jsx'

// Markkinointi (käyttäjän sisältö 12.12.2026), tallennus restaurant_promotions
// (0073 + 0074, hinnat lukitaan riville):
// - Mainosbanneri: 5 € / päivä, päivät kalenterista.
// - Ilmainen kuljetus: ravintolalle 3 € / kuljetus, päivät pakollisia ja
//   valinnainen budjetti (esim. 300 €) - kun budjetti täyttyy, kuljetus päättyy.
const BANNER_DAY_CENTS = 500
const FREE_DELIVERY_CENTS = 300
const DAY_MS = 86_400_000

// Valittu jakso: alkaa alkupäivän alusta (tänään = nyt) ja päättyy loppupäivän
// jälkeiseen keskiyöhön. Päivät lasketaan molemmat mukaan.
function rangeOf(from, to) {
  if (!from || !to) return null
  const end = new Date(to.getTime() + DAY_MS)
  const isToday = from.getTime() === new Date(new Date().setHours(0, 0, 0, 0)).getTime()
  return { startsAt: isToday ? new Date() : from, endsAt: end, days: rangeDays(from, to) }
}

const isLive = (p) => new Date(p.starts_at) <= new Date() && new Date(p.ends_at) > new Date()
const isUpcoming = (p) => new Date(p.starts_at) > new Date() && new Date(p.ends_at) > new Date(p.starts_at)

const formatDay = (iso) => new Date(iso).toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })
// Viimeinen päivä = päättymishetki miinus hetki (päättyy keskiyöllä).
const lastDay = (iso) => formatDay(new Date(new Date(iso).getTime() - 1))
const today0 = () => new Date(new Date().setHours(0, 0, 0, 0))

// Banneri voi alkaa aikaisintaan 72 h päästä (käyttäjä 12.12.2026): ensimmäinen
// kokonainen päivä, joka alkaa vähintään 72 h kuluttua.
const BANNER_LEAD_MS = 72 * 3_600_000
function bannerMinDay() {
  const t = new Date(Date.now() + BANNER_LEAD_MS)
  const day = new Date(t.getFullYear(), t.getMonth(), t.getDate())
  return day.getTime() === t.getTime() ? day : new Date(day.getTime() + DAY_MS)
}

// Yksi markkinointirivi: otsikko + pieni hinta, lyhyt kuvaus ja toimintarivi.
function PromoRow({ title, price, text, status, children }) {
  return (
    <section className="pd-promo2">
      <div className="pd-promo2__head">
        <h2>{title}</h2>
        {status && <span className="pd-promo2__status">{status}</span>}
        <span className="pd-promo2__price">{price}</span>
      </div>
      <p className="pd-promo2__text">{text}</p>
      <div className="pd-promo2__controls">{children}</div>
    </section>
  )
}

// Käynnissä tai tulossa oleva nosto: jakso ja lopetus / peruutus.
function ActiveControls({ promo, extra, busy, onEnd }) {
  const upcoming = isUpcoming(promo)
  const [confirm, tap] = useConfirmTap(onEnd)
  return (
    <>
      <span className="pd-promo2__meta">
        {formatDay(promo.starts_at)}–{lastDay(promo.ends_at)}
        {extra ? ` · ${extra}` : ''}
      </span>
      <span className="pd-spacer" />
      <button type="button" className={`pd-opt__link pd-opt__link--danger${confirm ? ' is-armed' : ''}`} onClick={tap} disabled={busy}>
        {confirm ? (upcoming ? 'Peru varmasti?' : 'Lopeta varmasti?') : upcoming ? 'Peru' : 'Lopeta'}
      </button>
    </>
  )
}

function BannerCard({ promo, busy, onStart, onEnd }) {
  const minDay = bannerMinDay()
  const [from, setFrom] = useState(() => bannerMinDay())
  const [to, setTo] = useState(() => new Date(bannerMinDay().getTime() + 6 * DAY_MS))
  const range = from >= minDay ? rangeOf(from, to) : null
  const total = range ? range.days * BANNER_DAY_CENTS : 0
  const [confirm, tap] = useConfirmTap(() => onStart(range))

  return (
    <PromoRow
      title="Mainosbanneri"
      price={`${formatPrice(BANNER_DAY_CENTS)} / päivä`}
      text="Ravintolasi bannerina etusivun yläosassa, merkitty pienellä Mainos-tekstillä."
      status={promo ? (isUpcoming(promo) ? 'Tulossa' : 'Käynnissä') : null}
    >
      {promo ? (
        <ActiveControls promo={promo} busy={busy} onEnd={onEnd} />
      ) : (
        <>
          <RangeCalendar
            from={from}
            to={to}
            minDate={minDay}
            note="aikaisintaan 72 h päästä"
            onChange={(f, t) => {
              setFrom(f)
              setTo(t)
            }}
          />
          <span className="pd-promo2__meta">
            {range ? `${range.days} pv · ${formatPrice(total)}` : `Aikaisintaan ${minDay.getDate()}.${minDay.getMonth() + 1}.`}
          </span>
          <span className="pd-spacer" />
          <button type="button" className="pd-btn pd-btn--primary pd-btn--sm" onClick={tap} disabled={busy || !range}>
            {confirm ? `Vahvista ${formatPrice(total)}` : 'Aloita'}
          </button>
        </>
      )}
    </PromoRow>
  )
}

function FreeDeliveryCard({ promo, used, busy, onStart, onEnd }) {
  const [from, setFrom] = useState(() => today0())
  const [to, setTo] = useState(() => new Date(today0().getTime() + 13 * DAY_MS))
  const [budget, setBudget] = useState('')
  const range = rangeOf(from, to)
  const budgetCents = budget.trim() === '' ? null : euroInputToCents(budget)
  const budgetOk = budgetCents === null || (budgetCents != null && budgetCents >= FREE_DELIVERY_CENTS)
  const [confirm, tap] = useConfirmTap(() => onStart(range, budgetCents))

  const usedCents = used * FREE_DELIVERY_CENTS
  const extra = promo
    ? promo.budget_cents
      ? `${formatPrice(Math.min(usedCents, promo.budget_cents))} / ${formatPrice(promo.budget_cents)} käytetty`
      : `${used} kuljetusta · ${formatPrice(usedCents)}`
    : ''

  return (
    <PromoRow
      title="Ilmainen kuljetus"
      price={`${formatPrice(FREE_DELIVERY_CENTS)} / kuljetus`}
      text="Asiakas ei maksa kuljetusta. Ravintolasi näkyy etusivun Ilmainen kuljetus -osiossa."
      status={promo ? (isUpcoming(promo) ? 'Tulossa' : 'Käytössä') : null}
    >
      {promo ? (
        <ActiveControls promo={promo} extra={extra} busy={busy} onEnd={onEnd} />
      ) : (
        <>
          <RangeCalendar
            from={from}
            to={to}
            onChange={(f, t) => {
              setFrom(f)
              setTo(t)
            }}
          />
          <div className="pd-price-input pd-promo2__budget">
            <input
              className="pd-input"
              inputMode="decimal"
              placeholder="Budjetti"
              aria-label="Budjetti euroina (valinnainen)"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
            <span aria-hidden="true">€</span>
          </div>
          <span className="pd-promo2__meta">
            {!budgetOk ? 'vähintään 3 €' : budgetCents ? `enintään ${Math.floor(budgetCents / FREE_DELIVERY_CENTS)} kuljetusta` : ''}
          </span>
          <span className="pd-spacer" />
          <button type="button" className="pd-btn pd-btn--primary pd-btn--sm" onClick={tap} disabled={busy || !range || !budgetOk}>
            {confirm ? 'Vahvista' : 'Aloita'}
          </button>
        </>
      )}
    </PromoRow>
  )
}

export default function MarketingView() {
  const { restaurant, ordersState, toast } = useDashboard()
  const api = useDashboardApi()
  const [promotions, setPromotions] = useState([])
  const [status, setStatus] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api
      .fetchPromotions(restaurant.id)
      .then((list) => {
        if (cancelled) return
        setPromotions(list)
        setStatus('ready')
      })
      .catch((err) => {
        console.error('Markkinoinnin haku epäonnistui', err)
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [api, restaurant.id])

  const current = (kind) => promotions.find((p) => p.kind === kind && (isLive(p) || isUpcoming(p)))
  const banner = current('banner')
  const freeDelivery = current('free_delivery')
  const freeUsed = freeDelivery
    ? ordersState.orders.filter(
        (o) =>
          o.delivery_method === 'delivery' &&
          o.status !== 'cancelled' &&
          new Date(o.created_at) >= new Date(freeDelivery.starts_at) &&
          new Date(o.created_at) < new Date(freeDelivery.ends_at),
      ).length
    : 0
  const past = promotions.filter((p) => p !== banner && p !== freeDelivery)

  async function run(action, okText) {
    setBusy(true)
    setError('')
    try {
      await action()
      setPromotions(await api.fetchPromotions(restaurant.id))
      toast(okText)
    } catch (err) {
      console.error('Markkinoinnin tallennus epäonnistui', err)
      setError('Tallennus epäonnistui. Tarkista yhteys ja yritä uudelleen.')
    } finally {
      setBusy(false)
    }
  }

  const start = (kind, priceCents, range, budgetCents) =>
    api.startPromotion(restaurant.id, {
      kind,
      priceCents,
      startsAt: range.startsAt.toISOString(),
      endsAt: range.endsAt.toISOString(),
      budgetCents,
    })

  return (
    <div className="pd-view pd-rep pd-mkt">
      {status === 'loading' && <div className="pd-skeleton pd-skeleton--block" />}
      {status === 'error' && <ErrorNote>Markkinointia ei voitu hakea. Tarkista yhteys.</ErrorNote>}

      {status === 'ready' && (
        <>
          <div className="pd-mkt__list">
            <BannerCard
              promo={banner}
              busy={busy}
              onStart={(range) => run(() => start('banner', BANNER_DAY_CENTS, range), 'Mainosbanneri tallennettu')}
              onEnd={() => run(() => api.endPromotion(banner.id), 'Mainosbanneri lopetettu')}
            />
            <FreeDeliveryCard
              promo={freeDelivery}
              used={freeUsed}
              busy={busy}
              onStart={(range, budgetCents) =>
                run(() => start('free_delivery', FREE_DELIVERY_CENTS, range, budgetCents), 'Ilmainen kuljetus tallennettu')
              }
              onEnd={() => run(() => api.endPromotion(freeDelivery.id), 'Ilmainen kuljetus lopetettu')}
            />
          </div>
          <ErrorNote>{error}</ErrorNote>
          <p className="pd-fin__note">Hinnat + alv.</p>

          {past.length > 0 && (
            <section className="pd-rep__section">
              <h2>Aiemmat</h2>
              <ul className="pd-mkt__past">
                {past.map((p) => (
                  <li key={p.id}>
                    <strong>{p.kind === 'banner' ? 'Mainosbanneri' : 'Ilmainen kuljetus'}</strong>
                    <span className="pd-muted">
                      {formatDay(p.starts_at)}–{new Date(p.ends_at) < new Date(p.starts_at) ? 'peruttu' : lastDay(p.ends_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
