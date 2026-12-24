import { useState } from 'react'
import { CourierSheet } from '../components/HomeFeed.jsx'
import { DEMO_COURIERS } from '../lib/demoCouriers.js'
import { formatPrice } from '../lib/format.js'

function Head({ title, sub }) {
  return (
    <div className="hf-row__head">
      <div className="hf-row__titles">
        <h2 className="hf-row__title">{title}</h2>
        <p className="hf-row__sub">{sub}</p>
      </div>
    </div>
  )
}

// 2A: jokainen kuljettaja lyhyenä hintaneuvotteluna (tarjous, vastatarjous, kaupat).
export function CourierTalks() {
  const [open, setOpen] = useState(null)
  return (
    <section className="hf-row hf-row--couriers" aria-label="Sovi hinta kuljettajan kanssa">
      <Head title="Sovi hinta kuljettajan kanssa" sub="Esimerkkejä. Tarjoukset tulevat maksun jälkeen." />
      <div className="hf-row__track ct-track">
        {DEMO_COURIERS.map((c) => (
          <button key={c.name} type="button" className="ct" onClick={() => setOpen(c)}>
            <span className="ct__who">
              <img src={c.photo} alt="" loading="lazy" />
              <strong>{c.name}</strong>
              <small>{c.rating} ★ ({c.reviews})</small>
            </span>
            <span className="ct__talk">
              <span>Tuon {formatPrice(c.priceCents + 80)}</span>
              <span className="ct__me">Kävisikö {formatPrice(c.priceCents - 20)}?</span>
              <span><b>{c.price}</b> ja kaupat</span>
            </span>
          </button>
        ))}
      </div>
      {open && <CourierSheet courier={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

// 2B: kaikki kuljettajat yhtenä kuvanauhana, valitun tiedot nauhan alla.
export function CourierStrip() {
  const [picked, setPicked] = useState(DEMO_COURIERS[0])
  const [open, setOpen] = useState(false)
  return (
    <section className="hf-row hf-row--couriers" aria-label="Kuljettajat ja hinnat">
      <Head title="Kuljettajat ja hinnat" sub="Valitse kuljettaja ja hinta itse" />
      <div className="cs" role="group" aria-label="Kuljettajat">
        {DEMO_COURIERS.map((c) => (
          <button key={c.name} type="button" aria-pressed={c === picked} aria-label={`${c.name}, alkaen ${c.price}`} onClick={() => setPicked(c)}>
            <img src={c.photo} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <div className="cs-info" aria-live="polite">
        <span>
          <strong>{picked.name}, alk. {picked.price}</strong>
          <small>{picked.rating} ★ ({picked.reviews}) · {picked.vehicle} · {picked.deliveries} toimitusta</small>
        </span>
        <button type="button" onClick={() => setOpen(true)}>Katso</button>
      </div>
      {open && <CourierSheet courier={picked} onClose={() => setOpen(false)} />}
    </section>
  )
}

// 2C ja 2D: sama runko, sisältö vaihtuu.
function CourierPicks({ className, children }) {
  const [open, setOpen] = useState(null)
  return (
    <section className="hf-row hf-row--couriers" aria-label="Kuljettajat ja hinnat">
      <Head title="Kuljettajat ja hinnat" sub="Valitse kuljettaja ja hinta itse" />
      <div className={`hf-row__track ${className}`}>
        {DEMO_COURIERS.map((c) => (
          <button key={c.name} type="button" onClick={() => setOpen(c)}>
            {children(c)}
          </button>
        ))}
      </div>
      {open && <CourierSheet courier={open} onClose={() => setOpen(null)} />}
    </section>
  )
}

// 2C: ilman kuvia, hinta isolla.
export function CourierPrices() {
  return (
    <CourierPicks className="cp">
      {(c) => (
        <>
          <span className="cp__price"><small>alk.</small> {c.price}</span>
          <strong>{c.name} · {c.vehicle}</strong>
          <small>{c.rating} ★ ({c.reviews})</small>
        </>
      )}
    </CourierPicks>
  )
}

// 2D: pienet kuvat, kaksi riviä päällekkäin.
export function CourierSmall() {
  return (
    <CourierPicks className="cm">
      {(c) => (
        <>
          <img src={c.photo} alt="" loading="lazy" />
          <span>
            <strong>{c.name}</strong>
            <span>alk. {c.price}</span>
            <small>{c.rating} ★ ({c.reviews})</small>
          </span>
        </>
      )}
    </CourierPicks>
  )
}
