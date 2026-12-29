import './Part.css'

export default function Notes({ value, onSave }) {
  return (
    <section className="part">
      <h2>Omat muistiinpanot</h2>
      <textarea aria-label="Omat muistiinpanot" placeholder="Näkyy vain HQ:ssa" defaultValue={value} onBlur={(event) => onSave(event.target.value)} />
    </section>
  )
}
