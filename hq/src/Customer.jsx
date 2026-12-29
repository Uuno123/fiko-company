import { useState } from 'react'
import { useParams } from 'react-router-dom'
import Badge, { CUSTOMER } from './Badge.jsx'
import Cells from './Cells.jsx'
import Facts, { Fact } from './Facts.jsx'
import Notes from './Notes.jsx'
import OrderRows from './OrderRows.jsx'
import Page from './Page.jsx'
import ReasonDialog from './ReasonDialog.jsx'
import RequestRows from './RequestRows.jsx'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { euro, euros, isRunning, number } from './orders.js'
import { isUndone } from './requests.js'
import './Cols.css'

// Yksi asiakas. onChange(id, muutokset) vaihtaa sen tiedot.
export default function Customer({ customers, requests, orders = EXAMPLE_ORDERS, onChange }) {
  const { id } = useParams()
  const customer = customers.find((item) => item.id === id)
  const [blocking, setBlocking] = useState(false)
  const back = { to: customer?.state === 'blocked' ? '/asiakkaat?nayta=estetyt' : '/asiakkaat', label: 'Takaisin asiakkaisiin' }
  if (!customer)
    return (
      <Page title="Asiakasta ei löydy" back={back}>
        <div className="rows">
          <p>Asiakas on ehkä poistanut tilinsä.</p>
        </div>
      </Page>
    )

  const [street, city] = customer.address.split(', ')
  const today = orders.filter((order) => order.customer.id === id)
  const running = today.find(isRunning)
  const own = requests.filter((request) => request.from === id)
  const undone = own.filter(isUndone).length
  return (
    <Page
      title={customer.name}
      back={back}
      badge={CUSTOMER[customer.state] && <Badge state={CUSTOMER[customer.state]} />}
      actions={
        customer.state === 'blocked' ? (
          <button type="button" className="button" onClick={() => onChange(id, { state: 'active', reason: undefined, last: 'Esto poistettu tänään' })}>
            Poista esto
          </button>
        ) : (
          <button type="button" className="button button--danger" onClick={() => setBlocking(true)}>
            Estä asiakas
          </button>
        )
      }
    >
      <Facts four>
        <Fact count={number(customer.orders)} name={customer.orders === 1 ? 'Tilaus yhteensä' : 'Tilausta yhteensä'}>
          <b>{today.length}</b> tänään
        </Fact>
        <Fact count={euros(customer.cents)} name="Ostanut yhteensä">
          <b>{euro(customer.orders ? customer.cents / customer.orders : 0)}</b> / tilaus
        </Fact>
        <Fact count={euros(customer.refundCents)} name="Hyvitetty yhteensä">
          <b>{customer.refunds}</b> {customer.refunds === 1 ? 'hyvitys' : 'hyvitystä'}
        </Fact>
        <Fact count={own.length} name={own.length === 1 ? 'Pyyntö' : 'Pyyntöä'}>
          <b>{undone}</b> hoitamatta
        </Fact>
      </Facts>
      <Cells
        items={[
          { label: 'Yhteystiedot', name: customer.phone, phone: true, text: customer.email },
          { label: 'Osoite', name: street, text: city },
          { label: 'Asiakkaana', name: `${customer.since} alkaen` },
        ]}
      />
      {customer.reason && (
        <section className="part">
          <h2>Miksi estettiin</h2>
          <p>{customer.reason}</p>
        </section>
      )}
      <div className="cols">
        <section>
          <h2>Tilaukset tänään</h2>
          {today.length === 0 ? <p>Ei tilauksia tänään</p> : <OrderRows orders={today} />}
        </section>
        <section>
          <h2>Toiveet ja pyynnöt</h2>
          {own.length === 0 ? <p>Ei toiveita tai pyyntöjä</p> : <RequestRows requests={own} />}
        </section>
      </div>
      <Notes key={id} value={customer.notes} onSave={(notes) => onChange(id, { notes })} />
      {blocking && (
        <ReasonDialog
          title={`Miksi ${customer.name} estetään?`}
          note={running && `Tilaus ${running.id} toimitetaan vielä. Esto koskee uusia tilauksia.`}
          action="Estä asiakas"
          onClose={() => setBlocking(false)}
          onSave={(reason) => {
            setBlocking(false)
            onChange(id, { state: 'blocked', reason, last: 'Estetty tänään' })
          }}
        />
      )}
    </Page>
  )
}
