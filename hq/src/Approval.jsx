import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { APPROVAL_TABS } from './Approvals.jsx'
import Badge, { APPLICATION } from './Badge.jsx'
import Cells from './Cells.jsx'
import Notes from './Notes.jsx'
import Page from './Page.jsx'
import ReasonDialog from './ReasonDialog.jsx'
import { isWaiting } from './applications.js'
import './Docs.css'
import './Part.css'

const DOC_TEXT = { missing: 'Ei vielä lähetetty', asked: 'Uusi kuva pyydetty' }

// Yksi hyväksyttävä asia. onChange(id, muutokset) vaihtaa sen tilan.
export default function Approval({ applications, onChange }) {
  const { id } = useParams()
  const item = applications.find((entry) => entry.id === id)
  const [rejecting, setRejecting] = useState(false)
  const isNew = item?.state === 'new'
  // Avaaminen vaihtaa merkin "Uusi" merkiksi "Avattu".
  useEffect(() => {
    if (isNew) onChange(id, { state: 'open' })
  }, [isNew, id, onChange])

  if (!item)
    return (
      <Page title="Hakemusta ei löydy" back={{ to: '/hakemukset', label: 'Takaisin hakemuksiin' }}>
        <div className="rows">
          <p>Se on ehkä poistettu.</p>
        </div>
      </Page>
    )

  const waiting = isWaiting(item)
  const docs = item.docs ?? []
  const missing = docs.filter((doc) => doc.state !== 'sent').length
  return (
    <Page
      title={item.name}
      back={{ to: APPROVAL_TABS.find((tab) => tab.kind === item.kind).to, label: 'Takaisin hakemuksiin' }}
      badge={<Badge state={APPLICATION[item.state]} />}
      actions={
        waiting ? (
          <>
            <button type="button" className="button button--danger" onClick={() => setRejecting(true)}>
              Hylkää
            </button>
            <button type="button" className="button button--main" disabled={missing > 0} onClick={() => onChange(id, { state: 'approved' })}>
              Hyväksy
            </button>
          </>
        ) : (
          <button type="button" className="button" onClick={() => onChange(id, { state: 'open', reason: undefined })}>
            Peru päätös
          </button>
        )
      }
    >
      <Cells items={item.cells} />
      {item.reason && (
        <section className="part">
          <h2>Miksi hylättiin</h2>
          <p>{item.reason}</p>
        </section>
      )}
      {docs.length > 0 && (
        <section className="part">
          <h2>Dokumentit</h2>
          {waiting && missing > 0 && <p>Voit hyväksyä, kun kaikki dokumentit on lähetetty.</p>}
          <ul className="docs">
            {docs.map((doc) => (
              <li key={doc.name}>
                <div className="docs__image">{doc.state === 'sent' ? 'Lähetetty kuva' : DOC_TEXT[doc.state]}</div>
                <strong>{doc.name}</strong>
                <span>{doc.hint}</span>
                {waiting && doc.state === 'sent' && (
                  <button type="button" className="button" onClick={() => onChange(id, { docs: docs.map((other) => (other === doc ? { ...doc, state: 'asked' } : other)) })}>
                    Pyydä uusi kuva
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Notes key={id} value={item.notes} onSave={(notes) => onChange(id, { notes })} />
      {rejecting && (
        <ReasonDialog
          title={`Miksi ${item.name} hylätään?`}
          action="Hylkää"
          onClose={() => setRejecting(false)}
          onSave={(reason) => {
            setRejecting(false)
            onChange(id, { state: 'rejected', reason })
          }}
        />
      )}
    </Page>
  )
}
