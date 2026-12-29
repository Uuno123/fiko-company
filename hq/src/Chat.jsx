import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Who } from './Badge.jsx'
import { clock } from './chats.js'
import { PATHS } from './requests.js'

// Yksi keskustelu: kuka, viestit ja vastaus.
export default function Chat({ chat, person, draft, onDraft, onSend, onChange }) {
  const log = useRef(null)
  const { who, order, messages, state } = chat
  // Uusin viesti on aina näkyvissä.
  useEffect(() => {
    log.current.scrollTop = log.current.scrollHeight
  }, [messages.length])

  function send(event) {
    event?.preventDefault()
    if (!draft.trim()) return
    onSend(draft.trim())
    onDraft('')
  }

  return (
    <section className="chat" aria-label={person ? `Keskustelu: ${person.name}` : 'Keskustelu'}>
      <header>
        <div>
          <strong>
            {person ? <Link to={`${PATHS[who]}/${person.id}`}>{person.name}</Link> : 'Poistettu tili'}
            <Who who={who} />
          </strong>
          <p>
            {order && <Link to={`/tilaukset/${order}`}>Tilaus {order}</Link>}
            {order && person && ', '}
            {person && <a href={`tel:${person.phone.replaceAll(' ', '')}`}>{person.phone}</a>}
          </p>
        </div>
        <button type="button" className="button" onClick={() => onChange({ state: state === 'done' ? 'open' : 'done' })}>
          {state === 'done' ? 'Avaa uudelleen' : 'Merkitse valmiiksi'}
        </button>
      </header>
      <ol ref={log} role="log" aria-label="Viestit" tabIndex={0}>
        {messages.map(({ mine, text, at }, n) => (
          <li key={n} className={mine ? 'is-mine' : undefined}>
            <p>{text}</p>
            <time>
              {mine && 'Sinä '}
              {clock(at)}
            </time>
          </li>
        ))}
      </ol>
      {state !== 'done' && (
        <form onSubmit={send}>
          <textarea
            autoFocus
            rows={1}
            aria-label="Vastaus"
            placeholder="Kirjoita vastaus"
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              // Enter lähettää, Shift ja Enter tekee uuden rivin.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send(event)
            }}
          />
          <button type="submit" className="button button--main" disabled={!draft.trim()}>
            Lähetä
          </button>
        </form>
      )}
    </section>
  )
}
