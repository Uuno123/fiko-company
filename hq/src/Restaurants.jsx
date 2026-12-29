import { useSearchParams } from 'react-router-dom'
import { RESTAURANT } from './Badge.jsx'
import Facts, { Fact, Rating } from './Facts.jsx'
import Page from './Page.jsx'
import Row from './Row.jsx'
import Tabs from './Tabs.jsx'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { average, dayOf, euro, euros, number } from './orders.js'

export const RESTAURANT_TABS = [
  { state: 'open', title: 'Auki', to: '/ravintolat', empty: 'Kaikki ravintolat ovat kiinni' },
  { state: 'closed', title: 'Kiinni', to: '/ravintolat?nayta=kiinni', empty: 'Kaikki ravintolat ovat auki' },
  { state: 'setup', title: 'Tulossa', to: '/ravintolat?nayta=tulossa', empty: 'Ei uusia ravintoloita tulossa' },
]

export const ordersOf = (restaurant, orders) => orders.filter((order) => order.restaurant.id === restaurant.id)

function textOf(restaurant, orders) {
  if (restaurant.state === 'setup') return `${restaurant.todo.filter(([, done]) => !done).length} asiaa puuttuu`
  const { count, food } = dayOf(ordersOf(restaurant, orders))
  if (count === 0) return 'Ei tilauksia tänään'
  return `${count} ${count === 1 ? 'tilaus' : 'tilausta'} tänään, ${euro(food)}`
}

export default function Restaurants({ restaurants, orders = EXAMPLE_ORDERS }) {
  const [params] = useSearchParams()
  const open = RESTAURANT_TABS.find((tab) => tab.title.toLowerCase() === params.get('nayta')) ?? RESTAURANT_TABS[0]
  const has = (state) => restaurants.filter((restaurant) => restaurant.state === state)
  const count = has('open').length + has('closed').length
  const day = dayOf(orders)
  return (
    <Page title="Ravintolat">
      <Facts>
        <Fact count={number(count)} name={count === 1 ? 'Ravintola' : 'Ravintolaa'}>
          <b>{has('open').length}</b> auki / <b>{has('closed').length}</b> kiinni
        </Fact>
        <Fact count={number(day.count)} name={day.count === 1 ? 'Tilaus tänään' : 'Tilausta tänään'}>
          <b>{day.running}</b> käynnissä / <b>{day.count - day.running}</b> valmista
        </Fact>
        <Fact count={euros(day.food)} name="Myynti tänään">
          <b>{euro(day.count ? day.food / day.count : 0)}</b> / tilaus
        </Fact>
        <Rating of={average(restaurants)} />
        <Fact count={euros(restaurants.reduce((sum, restaurant) => sum + restaurant.nextCents, 0))} name="Maksetaan ravintoloille">
          Maanantaina <b>4.1.</b>
        </Fact>
      </Facts>
      <Tabs label="Näytä ravintolat" open={open.title} items={RESTAURANT_TABS.map((tab) => ({ ...tab, count: has(tab.state).length }))} />
      <div className="rows">
        {has(open.state).length === 0 ? (
          <p>{open.empty}</p>
        ) : (
          <ul>
            {has(open.state).map((restaurant) => (
              <Row key={restaurant.id} to={`/ravintolat/${restaurant.id}`} title={restaurant.name} text={textOf(restaurant, orders)} time={restaurant.hours} state={RESTAURANT[restaurant.state]} />
            ))}
          </ul>
        )}
      </div>
    </Page>
  )
}
