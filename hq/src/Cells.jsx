import { Link } from 'react-router-dom'
import './Cells.css'

// Kolme tietoa vierekkäin sivun yläreunassa: [{ label, name, text, phone, to }].
// phone: puhelinnumero nimen alla, tai true, jos nimi itse on puhelinnumero.
// to: nimestä pääsee toiselle sivulle.
export default function Cells({ items }) {
  return (
    <div className="cells">
      {items.map(({ label, name, text, phone, to }) => (
        <section key={label}>
          <span>{label}</span>
          <strong>{phone === true ? <Phone number={name} /> : to ? <Link to={to}>{name}</Link> : name}</strong>
          {text && <span>{text}</span>}
          {phone && phone !== true && <Phone className="cells__phone" number={phone} />}
        </section>
      ))}
    </div>
  )
}

const Phone = ({ number, className }) => (
  <a className={className} href={`tel:${number.replaceAll(' ', '')}`}>
    {number}
  </a>
)
