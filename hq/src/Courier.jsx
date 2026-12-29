import { useState } from 'react'
import { useParams } from 'react-router-dom'
import Badge, { COURIER } from './Badge.jsx'
import Cells from './Cells.jsx'
import { COURIER_TABS, gigOf } from './Couriers.jsx'
import Facts, { Fact, Rating } from './Facts.jsx'
import Notes from './Notes.jsx'
import OrderRows from './OrderRows.jsx'
import Page from './Page.jsx'
import RequestRows from './RequestRows.jsx'
import ReasonDialog from './ReasonDialog.jsx'
import { docsOf } from './couriers.js'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { dayOf, euro, euros, number } from './orders.js'
import './Cols.css'

// Yksi kuski. onChange(id, muutokset) vaihtaa sen tiedot.
export default function Courier({ couriers, requests, orders = EXAMPLE_ORDERS, onChange }) {
  const { id } = useParams()
  const courier = couriers.find((item) => item.id === id)
  const [blocking, setBlocking] = useState(false)
  const back = { to: COURIER_TABS.find((tab) => tab.state === courier?.state)?.to ?? '/kuskit', label: 'Takaisin kuskeihin' }
  if (!courier)
    return (
      <Page title="Kuskia ei löydy" back={back}>
        <div className="rows">
          <p>Kuskia ei ole hyväksytty, tai se on poistettu.</p>
        </div>
      </Page>
    )

  const today = orders.filter((order) => order.courier?.id === id)
  const own = requests.filter((request) => request.from === id)
  const day = dayOf(today)
  const earned = today.reduce((sum, order) => sum + order.deliveryCents, 0)
  const gig = gigOf(courier, orders)
  return (
    <Page
      title={courier.name}
      back={back}
      badge={<Badge state={COURIER[courier.state]} />}
      actions={
        courier.state === 'blocked' ? (
          <button type="button" className="button" onClick={() => onChange(id, { state: 'offline', reason: undefined, seen: 'Esto poistettu tänään' })}>
            Poista esto
          </button>
        ) : (
          <button type="button" className="button button--danger" onClick={() => setBlocking(true)}>
            Estä kuski
          </button>
        )
      }
    >
      <Facts four>
        <Fact count={number(day.count)} name={day.count === 1 ? 'Keikka tänään' : 'Keikkaa tänään'}>
          <b>{euro(earned)}</b> kuljetuksista
        </Fact>
        <Fact count={number(courier.gigs)} name={courier.gigs === 1 ? 'Keikka yhteensä' : 'Keikkaa yhteensä'}>
          Kuskina <b>{courier.since}</b> alkaen
        </Fact>
        <Rating of={courier} />
        <Fact count={euros(courier.nextCents)} name="Seuraava maksu">
          {courier.nextCents > 0 ? (
            <>
              Maanantaina <b>4.1.</b>
            </>
          ) : (
            'Ei maksettavaa'
          )}
        </Fact>
      </Facts>
      <Cells
        items={[
          { label: 'Yhteystiedot', name: courier.phone, phone: true, text: courier.email },
          { label: 'Kulkuneuvo', name: courier.vehicle, text: courier.city },
          { label: 'Laskutus', name: courier.billing, text: courier.iban },
        ]}
      />
      {courier.reason && (
        <section className="part">
          <h2>Miksi estettiin</h2>
          <p>{courier.reason}</p>
        </section>
      )}
      <div className="cols">
        <section>
          <h2>Keikat tänään</h2>
          {today.length === 0 ? <p>Ei keikkoja tänään</p> : <OrderRows orders={today} textOf={(order) => order.customer.address} />}
        </section>
        <section>
          <h2>Dokumentit</h2>
          <dl>
            {docsOf(courier).map((name) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>Hyväksytty</dd>
              </div>
            ))}
          </dl>
          {own.length > 0 && (
            <>
              <h2>Toiveet ja pyynnöt</h2>
              <RequestRows requests={own} />
            </>
          )}
        </section>
      </div>
      <Notes key={id} value={courier.notes} onSave={(notes) => onChange(id, { notes })} />
      {blocking && (
        <ReasonDialog
          title={`Miksi ${courier.name} estetään?`}
          note={gig && `Tilaus ${gig.id} on vielä kesken. Vaihda sille myös kuski.`}
          action="Estä kuski"
          onClose={() => setBlocking(false)}
          onSave={(reason) => {
            setBlocking(false)
            onChange(id, { state: 'blocked', reason, seen: 'Estetty tänään' })
          }}
        />
      )}
    </Page>
  )
}
