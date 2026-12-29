import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import './Page.css'

// Joka sivun runko: otsikko on samalla korkeudella kuin sivupalkin logo, ja viiva jatkuu samasta kohdasta.
// back: { to, label } = alasivu, nuoli otsikon edessä. badge: merkki otsikon perässä. actions: napit oikealla.
export default function Page({ title, back, badge, actions, children }) {
  return (
    <main className="page">
      <header className="page__head">
        {back && (
          <Link to={back.to} className="page__back" aria-label={back.label}>
            <ArrowLeft aria-hidden="true" />
          </Link>
        )}
        <h1>
          {title}
          <span className="page__dot">.</span>
        </h1>
        {badge}
        {actions && <div className="page__actions">{actions}</div>}
      </header>
      {children}
    </main>
  )
}
