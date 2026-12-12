import { useCallback, useEffect, useState } from 'react'
import { useDashboardApi } from '../api.js'
import { useDashboard } from '../context.js'
import { ErrorNote, Segmented } from '../ui.jsx'
import { relativeDay } from '../utils.js'

const STAR_PATH =
  'M11.1 3.3a1 1 0 0 1 1.8 0l2.2 4.6 5 .7a1 1 0 0 1 .56 1.7l-3.62 3.53.86 4.98a1 1 0 0 1-1.45 1.05L12 17.5l-4.45 2.36a1 1 0 0 1-1.45-1.05l.86-4.98L3.34 10.3a1 1 0 0 1 .56-1.7l5-.7Z'

// Täytetyt tähdet ilman lucidea; päällä valkoinen, pois harmaa (12.12.2026).
function Stars({ value, size = 13 }) {
  return (
    <span className="pd-stars" aria-label={`${value} / 5 tähteä`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={n <= value ? 'is-on' : ''} aria-hidden="true">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </span>
  )
}

const FILTERS = [
  { value: 'all', label: 'Kaikki' },
  { value: 'unanswered', label: 'Vastaamatta' },
  { value: 'low', label: '1–3 tähteä' },
]

const REPLY_MAX = 500

function ReviewItem({ review, onReply }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(review.reply ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function publish() {
    setBusy(true)
    setError('')
    const failed = await onReply(review.id, text.trim())
    setBusy(false)
    if (failed) setError('Vastauksen tallennus epäonnistui. Yritä uudelleen.')
    else setOpen(false)
  }

  return (
    <li className="pd-review">
      <div className="pd-review__head">
        <Stars value={review.rating} />
        <strong>{review.author_name}</strong>
        <span className="pd-muted">{relativeDay(review.created_at)}</span>
      </div>
      {review.comment ? <p className="pd-review__text">{review.comment}</p> : <p className="pd-review__text pd-muted">Pelkkä tähtiarvio</p>}
      {open ? (
        <div className="pd-review__compose">
          <textarea
            className="pd-input pd-textarea"
            rows={3}
            maxLength={REPLY_MAX}
            placeholder="Kiitä palautteesta ja kerro tarvittaessa mitä teette asialle"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <ErrorNote>{error}</ErrorNote>
          <div className="pd-button-row">
            <button type="button" className="pd-btn pd-btn--ghost pd-btn--sm" onClick={() => setOpen(false)} disabled={busy}>
              Peruuta
            </button>
            <button type="button" className="pd-btn pd-btn--primary pd-btn--sm" disabled={busy || (!text.trim() && !review.reply)} onClick={publish}>
              {busy ? 'Tallennetaan...' : review.reply && !text.trim() ? 'Poista vastaus' : 'Julkaise vastaus'}
            </button>
          </div>
        </div>
      ) : review.reply ? (
        <div className="pd-review__reply">
          <strong>Vastauksesi</strong>
          <p>{review.reply}</p>
          <button type="button" className="pd-link" onClick={() => setOpen(true)}>
            Muokkaa vastausta
          </button>
        </div>
      ) : (
        <button type="button" className="pd-review__answer" onClick={() => setOpen(true)}>
          Vastaa
        </button>
      )}
    </li>
  )
}

// Asiakkaiden arvostelut (restaurant_reviews, 0054): arvostella voi vain
// asiakas, jolla on ravintolasta valmis tilaus. Vastaus näkyy asiakkaille
// ravintolan arvosteluissa (0057).
export default function ReviewsView() {
  const { restaurant, toast } = useDashboard()
  const api = useDashboardApi()
  const [reviews, setReviews] = useState([])
  const [status, setStatus] = useState('loading')
  const [filter, setFilter] = useState('all')

  const fetchReviews = useCallback(() => api.fetchReviews(restaurant.id), [api, restaurant.id])

  useEffect(() => {
    let cancelled = false
    fetchReviews()
      .then((list) => {
        if (cancelled) return
        setReviews(list)
        setStatus('ready')
      })
      .catch((error) => {
        console.error('Arvostelujen haku epäonnistui', error)
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [fetchReviews])

  async function reply(id, text) {
    try {
      await api.replyToReview(id, text)
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, reply: text || null } : r)))
      toast(text ? 'Vastaus julkaistu' : 'Vastaus poistettu')
      return false
    } catch (error) {
      console.error('Vastauksen tallennus epäonnistui', error)
      return true
    }
  }

  const count = reviews.length
  const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0
  const answered = reviews.filter((r) => r.reply).length
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((r) => r.rating === stars).length }))
  const visible = reviews.filter((r) => (filter === 'unanswered' ? !r.reply : filter === 'low' ? r.rating <= 3 : true))

  // Arviot pelkistetty 12.12.2026: yhteenvetokortti kuten historiassa, lista ilman laatikoita.
  return (
    <div className="pd-view pd-rep pd-revs">
      {status === 'error' && <ErrorNote>Arvosteluja ei voitu hakea. Tarkista yhteys.</ErrorNote>}
      {status === 'loading' && <div className="pd-skeleton pd-skeleton--block" />}

      {status === 'ready' && count === 0 && (
        <p className="pd-rep__empty">
          Ei vielä arvioita. Asiakas voi arvioida ravintolan, kun tilaus on valmis. Arviot ja vastauksesi näkyvät täällä.
        </p>
      )}

      {status === 'ready' && count > 0 && (
        <>
          <section className="pd-hist__summary pd-rep__summary">
            <div className="pd-hist__sales">
              <span>
                Keskiarvo · {count} {count === 1 ? 'arvio' : 'arviota'}
              </span>
              <strong className="pd-revs__avg">
                {average.toFixed(1).replace('.', ',')}
                <Stars value={Math.round(average)} size={15} />
              </strong>
            </div>
            <div className="pd-hist__facts">
              {distribution
                .filter((row) => row.count > 0)
                .map((row) => (
                  <span key={row.stars}>
                    {row.stars} ★ <b>{row.count}</b>
                  </span>
                ))}
              <span>
                vastattu <b>{Math.round((answered / count) * 100)} %</b>
              </span>
            </div>
          </section>

          <section className="pd-rep__section">
            <div className="pd-revs__bar">
              <h2>Arviot</h2>
              <Segmented size="sm" value={filter} onChange={setFilter} options={FILTERS} label="Suodatus" />
            </div>
            {visible.length === 0 ? (
              <p className="pd-rep__empty">Ei arvioita tällä suodatuksella.</p>
            ) : (
              <ul className="pd-reviews">
                {visible.map((review) => (
                  <ReviewItem key={review.id} review={review} onReply={reply} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
