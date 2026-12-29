import { useParams } from 'react-router-dom'
import Badge, { RESTAURANT } from './Badge.jsx'
import Cells from './Cells.jsx'
import Facts, { Fact, Rating } from './Facts.jsx'
import Notes from './Notes.jsx'
import OrderRows from './OrderRows.jsx'
import Page from './Page.jsx'
import { ordersOf, RESTAURANT_TABS } from './Restaurants.jsx'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { dayOf, euro, euros, number, orderText } from './orders.js'
import './Cols.css'

// Yksi ravintola. onChange(id, muutokset) vaihtaa sen tiedot.
export default function Restaurant({ restaurants, orders = EXAMPLE_ORDERS, onChange }) {
  const { id } = useParams()
  const restaurant = restaurants.find((item) => item.id === id)
  const back = { to: RESTAURANT_TABS.find((tab) => tab.state === restaurant?.state)?.to ?? '/ravintolat', label: 'Takaisin ravintoloihin' }
  if (!restaurant)
    return (
      <Page title="Ravintolaa ei löydy" back={back}>
        <div className="rows">
          <p>Ravintolaa ei ole hyväksytty, tai se on poistettu.</p>
        </div>
      </Page>
    )

  const setup = restaurant.state === 'setup'
  const today = ordersOf(restaurant, orders)
  const day = dayOf(today)
  return (
    <Page title={restaurant.name} back={back} badge={<Badge state={RESTAURANT[restaurant.state]} />}>
      {!setup && (
        <Facts four>
          <Fact count={number(day.count)} name={day.count === 1 ? 'Tilaus tänään' : 'Tilausta tänään'}>
            <b>{day.running}</b> käynnissä / <b>{day.count - day.running}</b> valmista
          </Fact>
          <Fact count={euros(day.food)} name="Myynti tänään">
            <b>{euro(day.count ? day.food / day.count : 0)}</b> / tilaus
          </Fact>
          <Rating of={restaurant} />
          <Fact count={euros(restaurant.nextCents)} name="Seuraava maksu">
            Maanantaina <b>4.1.</b>
          </Fact>
        </Facts>
      )}
      <Cells
        items={[
          { label: 'Yhteyshenkilö', name: restaurant.contact, text: restaurant.email, phone: restaurant.contactPhone },
          { label: 'Osoite', name: restaurant.address ?? 'Puuttuu', phone: restaurant.phone },
          { label: 'Tilinumero', name: restaurant.iban ?? 'Puuttuu', text: restaurant.business && `Y-tunnus ${restaurant.business}` },
        ]}
      />
      {setup ? (
        <div className="cols cols--one">
          <section>
            <h2>Ennen avaamista</h2>
            <Lines items={restaurant.todo.map(([name, done]) => [name, done ? 'Valmis' : 'Puuttuu'])} />
          </section>
        </div>
      ) : (
        <div className="cols">
          <section>
            <h2>Tilaukset tänään</h2>
            {today.length === 0 ? <p>Ei tilauksia tänään</p> : <OrderRows orders={today} nameOf={(order) => order.customer.name} textOf={(order) => (order.state === 'searching' ? 'Ei vielä kuskia' : orderText(order))} />}
          </section>
          <section>
            <h2>Aukioloajat</h2>
            <Lines items={[...restaurant.week, ['Bidropissa', `${restaurant.since} alkaen`]]} />
          </section>
        </div>
      )}
      <Notes key={id} value={restaurant.notes} onSave={(notes) => onChange(id, { notes })} />
    </Page>
  )
}

const Lines = ({ items }) => (
  <dl>
    {items.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
)
