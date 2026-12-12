import { useState } from 'react'
import { ErrorNote, Field, Modal } from '../../ui.jsx'
import { formatPrice } from '../../utils.js'

// Tarjous koko kategoriaan (12.12.2026): sama alennusprosentti ja kesto kaikille
// kategorian tuotteille. Sama tallennusmalli kuin tuotteen omassa tarjouksessa
// (0072): price_cents = uusi hinta, original_price_cents = normaali hinta.
export function isOfferLive(item) {
  return (
    item.original_price_cents != null &&
    item.original_price_cents > item.price_cents &&
    (!item.offer_ends_at || new Date(item.offer_ends_at) > new Date())
  )
}

const normalPrice = (item) => (isOfferLive(item) ? item.original_price_cents : item.price_cents)

export default function CategoryOfferModal({ category, items, onClose, onApply }) {
  const [percent, setPercent] = useState('')
  const [hours, setHours] = useState('')
  const [minutes, setMinutes] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const p = Number(percent.replace(',', '.'))
  const validPercent = Number.isFinite(p) && p > 0 && p < 100
  const h = hours.trim() === '' ? 0 : Number(hours)
  const m = minutes.trim() === '' ? 0 : Number(minutes)
  const validDuration = Number.isInteger(h) && Number.isInteger(m) && h >= 0 && m >= 0 && m <= 59 && h * 60 + m <= 30 * 24 * 60
  const durationMs = validDuration ? (h * 60 + m) * 60_000 : 0
  const example = items[0]

  async function apply() {
    if (!validPercent) return setError('Anna alennus prosentteina, esim. 20')
    if (!validDuration) return setError('Tarkista kesto (minuutit 0–59)')
    setBusy(true)
    setError('')
    const endsAt = durationMs ? new Date(Date.now() + durationMs).toISOString() : null
    const changes = items
      .map((item) => {
        const normal = normalPrice(item)
        const next = Math.round((normal * (100 - p)) / 100)
        return next < normal ? { id: item.id, price_cents: next, original_price_cents: normal, offer_ends_at: endsAt } : null
      })
      .filter(Boolean)
    const failed = await onApply(changes)
    setBusy(false)
    if (failed) setError(`${failed} tuotteen tallennus epäonnistui. Yritä uudelleen.`)
  }

  return (
    <Modal
      title={`Tarjous: ${category}`}
      onClose={onClose}
      footer={
        <button type="button" className="pd-btn pd-btn--primary" onClick={apply} disabled={busy}>
          {busy ? 'Tallennetaan...' : `Aseta tarjous ${items.length} tuotteelle`}
        </button>
      }
    >
      <div className="pd-offer pd-offer--modal">
        <Field label="Alennus">
          <div className="pd-price-input pd-price-input--hours">
            <input className="pd-input" inputMode="decimal" placeholder="20" autoFocus value={percent} onChange={(e) => setPercent(e.target.value)} />
            <span aria-hidden="true">%</span>
          </div>
        </Field>
        <Field label="Kesto">
          <div className="pd-duration">
            <div className="pd-price-input pd-price-input--hours">
              <input className="pd-input" inputMode="numeric" placeholder="0" aria-label="Tunnit" value={hours} onChange={(e) => setHours(e.target.value)} />
              <span aria-hidden="true">h</span>
            </div>
            <div className="pd-price-input pd-price-input--hours">
              <input className="pd-input" inputMode="numeric" placeholder="0" aria-label="Minuutit" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
              <span aria-hidden="true">min</span>
            </div>
          </div>
        </Field>
      </div>
      <p className="pd-offer__ends">
        {validPercent && example
          ? `Esim. ${example.name}: ${formatPrice(normalPrice(example))} → ${formatPrice(Math.round((normalPrice(example) * (100 - p)) / 100))}. `
          : ''}
        {durationMs ? `Päättyy ${new Date(Date.now() + durationMs).toLocaleString('fi-FI', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}.` : 'Ilman kestoa voimassa kunnes poistat.'}
      </p>
      <ErrorNote>{error}</ErrorNote>
    </Modal>
  )
}
