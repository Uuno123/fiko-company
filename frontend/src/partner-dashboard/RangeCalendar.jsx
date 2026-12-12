import { useEffect, useRef, useState } from 'react'

// Aikavälin valinta yhdestä kalenterista (käyttäjä 12.12.2026): ensimmäinen
// painallus valitsee alkupäivän, toinen samasta kalenterista loppupäivän.
// Avautuu napin alle ja sulkeutuu, kun väli on valittu. Menneitä päiviä ei voi
// valita. Päivät ovat paikallisen ajan keskiöitä (Date).
const WEEKDAYS = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su']
const DAY_MS = 86_400_000

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const sameDay = (a, b) => a && b && a.getTime() === b.getTime()
const short = (d) => `${d.getDate()}.${d.getMonth() + 1}.`

export function rangeLabel(from, to) {
  if (!from) return 'Valitse päivät'
  if (!to) return `${short(from)} – valitse loppu`
  return sameDay(from, to) ? short(from) : `${short(from)} – ${short(to)}`
}

export function rangeDays(from, to) {
  return from && to ? Math.round((to - from) / DAY_MS) + 1 : 0
}

// minDate: aikaisin valittava päivä (oletus tänään), esim. banneri 72 h päähän.
export default function RangeCalendar({ from, to, onChange, minDate, note }) {
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => {
    const base = from ?? new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })
  const [hover, setHover] = useState(null)
  const root = useRef(null)
  const today = startOfDay(new Date())
  const min = minDate ? startOfDay(minDate) : today

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  function pick(day) {
    if (!from || to || day < from) {
      onChange(day, null)
    } else {
      onChange(from, day)
      setOpen(false)
    }
  }

  // Ma = 0 ... su = 6
  const lead = (month.getDay() + 6) % 7
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))]
  const end = to ?? (from && hover && hover >= from ? hover : null)
  const canPrev = month > new Date(min.getFullYear(), min.getMonth(), 1)

  return (
    <div className="pd-rcal" ref={root}>
      <button type="button" className={`pd-rcal__field${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {rangeLabel(from, to)}
      </button>
      {open && (
        <div className="pd-rcal__pop" role="dialog" aria-label="Valitse päivät">
          <div className="pd-rcal__head">
            <button
              type="button"
              aria-label="Edellinen kuukausi"
              disabled={!canPrev}
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            >
              ‹
            </button>
            <span>{month.toLocaleDateString('fi-FI', { month: 'long', year: 'numeric' })}</span>
            <button type="button" aria-label="Seuraava kuukausi" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
              ›
            </button>
          </div>
          <div className="pd-rcal__grid" onPointerLeave={() => setHover(null)}>
            {WEEKDAYS.map((w) => (
              <span key={w} className="pd-rcal__wd">
                {w}
              </span>
            ))}
            {cells.map((day, i) =>
              day ? (
                <button
                  key={i}
                  type="button"
                  disabled={day < min}
                  className={[
                    'pd-rcal__day',
                    sameDay(day, from) && 'is-start',
                    sameDay(day, end) && 'is-end',
                    from && end && day > from && day < end && 'is-between',
                    sameDay(day, today) && 'is-today',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onPointerEnter={() => setHover(day)}
                  onClick={() => pick(day)}
                >
                  {day.getDate()}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
          <p className="pd-rcal__hint">
            {!from || to ? 'Valitse alkupäivä' : 'Valitse loppupäivä'}
            {note ? ` · ${note}` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
