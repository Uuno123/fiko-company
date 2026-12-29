import { createPortal } from 'react-dom'
import { formatPrice } from '../lib/format.js'
import './PaySuccessOverlay.css'

// Maksun animaatio kaikilla maksutavoilla (15.11. ja 29.12.2026). Stripen
// korttikentissä ei ole omaa. phase "processing": pyörivä rengas, phase "done":
// rengas täyttyy, väkänen piirtyy ja kerros häipyy itse seuraavan sivun päältä
// (PAY_DONE_MS jälkeen kerroksen voi poistaa).
export const PAY_DONE_MS = 1900

export default function PaySuccessOverlay({ phase, method, amountCents }) {
  const done = phase === 'done'
  const wallet = method === 'apple' ? 'Apple Pay' : method === 'google' ? 'Google Pay' : 'Maksukortti'

  return createPortal(
    <div className={`pay-anim${done ? ' pay-anim--done' : ''}`} role="status" aria-live="polite">
      <div className="pay-anim__card">
        <div className="pay-anim__badge" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle className="pay-anim__track" cx="60" cy="60" r="52" />
            <circle className="pay-anim__ring" cx="60" cy="60" r="52" />
            <path className="pay-anim__check" d="M38 62 53 77 83 45" />
          </svg>
        </div>
        <p className="pay-anim__title">{done ? 'Maksu hyväksytty' : 'Maksetaan…'}</p>
        <p className="pay-anim__amount">{formatPrice(amountCents)}</p>
        <p className="pay-anim__method">{wallet}</p>
      </div>
    </div>,
    document.body,
  )
}
