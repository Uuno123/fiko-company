import { useEffect, useRef } from 'react'
import { ShieldCheck } from 'lucide-react'
import { cancelReasonSentence } from '../lib/cancelReasons.js'
import './OrderChangeNotice.css'

// Ilmoituksen tekstit. Ammattimaisempi ulkoasu (käyttäjän pyyntö 12.12.2026):
// vasemmalle tasattu otsikko, tilausnumero pienenä, syy omana kappaleenaan ja
// veloitus omana rivinään - ei isoa värillistä kuvaketta eikä punaista reunusta.
const COPY = {
  cancelled: {
    title: 'Tilaus peruttiin',
    text: (order) => cancelReasonSentence(order),
    refund: true,
  },
  released: {
    title: 'Kuljettaja vaihtuu',
    text: () =>
      'Kuljettaja joutui luopumaan tilauksestasi. Etsimme sille uuden kuljettajan, ja näet tilanteen tilauksen seurannasta.',
    refund: false,
  },
}

// Asiakkaalle näytettävä ilmoitus tilauksen muutoksesta, jota hän ei itse tehnyt:
// ravintola perui tilauksen tai kuljettaja luopui keikasta. ActiveOrderBubble
// päättää milloin ilmoitus näytetään (kerran per tapahtuma).
function OrderChangeNotice({ notice, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    // Kohdistus ikkunaan, ei nappiin: napin ympärille ei piirry kohdistusreunusta.
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const copy = COPY[notice.kind]
  const order = notice.order ?? {}

  return (
    <div className="order-change-notice-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        className={`order-change-notice order-change-notice--${notice.kind}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="order-change-notice-title"
        aria-describedby="order-change-notice-text"
        onClick={(e) => e.stopPropagation()}
      >
        {order.order_number && <p className="order-change-notice__meta">Tilaus {order.order_number}</p>}
        <h2 className="order-change-notice__title" id="order-change-notice-title">
          {copy.title}
        </h2>
        <p className="order-change-notice__text" id="order-change-notice-text">
          {copy.text(order)}
        </p>
        {copy.refund && (
          <div className="order-change-notice__refund">
            <ShieldCheck size={20} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <strong>Sinua ei veloiteta</strong>
              <span>Kortiltasi varattu summa vapautuu automaattisesti.</span>
            </div>
          </div>
        )}
        <button type="button" className="order-change-notice__ok" onClick={onClose}>
          Selvä
        </button>
      </div>
    </div>
  )
}

export default OrderChangeNotice
