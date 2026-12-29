import { useParams } from 'react-router-dom'
import Badge, { ORDER } from './Badge.jsx'
import Cells from './Cells.jsx'
import Page from './Page.jsx'
import { EXAMPLE_ORDERS, SERVICE_CENTS } from './exampleOrders.js'
import { euro, foodCents, isRunning } from './orders.js'
import './Cols.css'

// Yksi tilaus: kaikki, mitä tarvitaan, kun joku soittaa. Napit eivät tee vielä
// mitään, koska peruutuksen, hyvityksen ja kuskin vaihdon säännöt sovitaan ensin.
export default function Order({ orders = EXAMPLE_ORDERS }) {
  const { id } = useParams()
  const order = orders.find((item) => item.id === id)
  const parent = order?.state === 'delivered' ? '?nayta=valmiit' : order?.state === 'cancelled' ? '?nayta=perutut' : ''
  const back = { to: `/tilaukset${parent}`, label: 'Takaisin tilauksiin' }
  if (!order)
    return (
      <Page title="Tilausta ei löydy" back={back}>
        <div className="rows">
          <p>Tarkista tilausnumero.</p>
        </div>
      </Page>
    )
  const { customer, courier, restaurant } = order
  const lines = [...order.items, ...(order.courier || isRunning(order) ? [['Kuljetus', order.deliveryCents]] : []), ['Palvelumaksu', SERVICE_CENTS]]
  return (
    <Page
      title={`Tilaus ${order.id}`}
      back={back}
      badge={<Badge state={ORDER[order.state]} />}
      actions={
        order.state !== 'cancelled' && (
          <>
            {isRunning(order) && (
              <button type="button" className="button button--danger">
                Peru tilaus
              </button>
            )}
            {isRunning(order) && courier && (
              <button type="button" className="button">
                Vaihda kuski
              </button>
            )}
            <button type="button" className="button">
              Hyvitä
            </button>
          </>
        )
      }
    >
      <Cells
        items={[
          { label: 'Asiakas', ...customer, text: customer.address, to: `/asiakkaat/${customer.id}` },
          courier ? { label: 'Kuski', ...courier, text: courier.vehicle, to: `/kuskit/${courier.id}` } : { label: 'Kuski', name: isRunning(order) ? 'Ei vielä kuskia' : 'Ei kuskia' },
          { label: 'Ravintola', ...restaurant, text: restaurant.address, to: `/ravintolat/${restaurant.id}` },
        ]}
      />
      <div className="cols">
        <section>
          <h2>Tuotteet</h2>
          <dl>
            {lines.map(([name, cents]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{cents == null ? 'Ei vielä sovittu' : euro(cents)}</dd>
              </div>
            ))}
            <div className="cols__total">
              <dt>Yhteensä</dt>
              <dd>{euro(foodCents(order) + (order.deliveryCents ?? 0) + SERVICE_CENTS)}</dd>
            </div>
          </dl>
        </section>
        <section>
          <h2>Vaiheet</h2>
          <ol>
            {order.steps.map(([name, time]) => (
              <li key={name} className={time ? 'is-done' : undefined}>
                <span>{name}</span>
                <span>{time ?? ''}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Page>
  )
}
