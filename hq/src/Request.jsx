import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import Badge, { REQUEST } from './Badge.jsx'
import Cells from './Cells.jsx'
import Notes from './Notes.jsx'
import Page from './Page.jsx'
import { PATHS } from './requests.js'
import './Part.css'

// Yksi kuskin tai asiakkaan toive tai pyyntö. who: courier tai customer, people: heidät kaikki. onChange(id, muutokset) vaihtaa sen tilan.
export default function Request({ who, requests, people, onChange }) {
  const { id } = useParams()
  const request = requests.find((item) => item.id === id && item.who === who)
  const isNew = request?.state === 'new'
  // Avaaminen vaihtaa merkin "Uusi" merkiksi "Avattu", kuten hakemuksissa.
  useEffect(() => {
    if (isNew) onChange(id, { state: 'open' })
  }, [isNew, id, onChange])
  const back = { to: `${PATHS[who]}?nayta=pyynnot`, label: 'Takaisin pyyntöihin' }
  if (!request)
    return (
      <Page title="Pyyntöä ei löydy" back={back}>
        <div className="rows">
          <p>Se on ehkä poistettu.</p>
        </div>
      </Page>
    )

  const person = people.find((item) => item.id === request.from)
  const done = request.state === 'done'
  return (
    <Page
      title={request.title}
      back={back}
      badge={<Badge state={REQUEST[request.state]} />}
      actions={
        <button type="button" className={done ? 'button' : 'button button--main'} onClick={() => onChange(id, { state: done ? 'open' : 'done' })}>
          {done ? 'Avaa uudelleen' : 'Merkitse hoidetuksi'}
        </button>
      }
    >
      <Cells
        items={[
          { label: who === 'courier' ? 'Kuski' : 'Asiakas', name: person.name, to: `${PATHS[who]}/${person.id}`, text: person.email, phone: person.phone },
          { label: 'Mitä', name: request.kind },
          { label: 'Lähetetty', name: request.time },
        ]}
      />
      <section className="part">
        <h2>Viesti</h2>
        <p>{request.text}</p>
      </section>
      <Notes key={id} value={request.notes} onSave={(notes) => onChange(id, { notes })} />
    </Page>
  )
}
