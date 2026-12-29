import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import ApplicationRows from './ApplicationRows.jsx'
import { APPLICATION, byState, ORDER } from './Badge.jsx'
import Facts, { Fact } from './Facts.jsx'
import OrderRows from './OrderRows.jsx'
import Page from './Page.jsx'
import { ofKind } from './applications.js'
import { EXAMPLE_ORDERS, SERVICE_CENTS } from './exampleOrders.js'
import { dayOf, euros, isRunning, number } from './orders.js'
import './Home.css'

// Näin monta riviä listassa näkyy, loput omalla sivullaan.
const SHOWN = 5

// Etusivun luvut ovat käyttäjän valitsemat (29.12.2026). Luku vie omalle sivulleen.
export default function Home({ orders = EXAMPLE_ORDERS, applications, couriers, restaurants, customers }) {
  const users = customers.filter((customer) => customer.state !== 'blocked')
  const newUsers = users.filter((customer) => customer.state === 'new').length
  const active = couriers.filter((courier) => courier.state !== 'blocked')
  const online = active.filter((courier) => courier.state === 'online')
  const live = restaurants.filter((restaurant) => restaurant.state !== 'setup')
  const open = live.filter((restaurant) => restaurant.state === 'open')
  const day = dayOf(orders)
  return (
    <Page title="Etusivu">
      <Facts>
        <Fact to="/asiakkaat" count={number(users.length)} name={users.length === 1 ? 'Käyttäjä' : 'Käyttäjää'}>
          <b>{number(newUsers)}</b> {newUsers === 1 ? 'uusi' : 'uutta'} tänään
        </Fact>
        <Fact to="/kuskit" count={number(active.length)} name={active.length === 1 ? 'Kuski' : 'Kuskia'}>
          <b>{number(online.length)}</b> online / <b>{number(active.length - online.length)}</b> offline
        </Fact>
        <Fact to="/ravintolat" count={number(live.length)} name={live.length === 1 ? 'Ravintola' : 'Ravintolaa'}>
          <b>{number(open.length)}</b> auki / <b>{number(live.length - open.length)}</b> kiinni
        </Fact>
        <Fact to="/tilaukset" count={number(day.count)} name={day.count === 1 ? 'Tilaus tänään' : 'Tilausta tänään'}>
          <b>{number(day.running)}</b> käynnissä / <b>{number(day.count - day.running)}</b> valmista
        </Fact>
        <Fact to="/raha" count={euros(day.food)} name="Myynti tänään">
          <b>{euros(day.count * SERVICE_CENTS)}</b> Bidropille
        </Fact>
      </Facts>
      <div className="lists">
        <List title="Ravintoloiden hakemukset" list={ofKind(applications, 'restaurant')} states={APPLICATION} to="/hakemukset?nayta=ravintolat" empty="Ei hakemuksia" />
        <List title="Kuskien hakemukset" list={ofKind(applications, 'courier')} states={APPLICATION} to="/hakemukset" empty="Ei hakemuksia" />
        <List wide title="Tilaukset käynnissä" list={orders.filter(isRunning)} states={ORDER} to="/tilaukset" empty="Ei tilauksia käynnissä" rows={(list) => <OrderRows orders={list} />} />
      </div>
    </Page>
  )
}

// rows: rivien oma ulkoasu, muuten hakemuksen rivi.
function List({ wide, title, list, states, to, empty, rows = (items) => <ApplicationRows items={items} /> }) {
  const shown = byState(list, states).slice(0, SHOWN)
  return (
    <section className={wide ? 'lists__wide' : undefined}>
      <header>
        <h2>{title}</h2>
        {list.length > 0 && <Summary list={list} states={states} />}
      </header>
      {shown.length === 0 ? <p>{empty}</p> : rows(shown)}
      {list.length > SHOWN && (
        <Link to={to} className="lists__all">
          Näytä kaikki {list.length}
        </Link>
      )}
    </section>
  )
}

// "2 uutta / 1 avattu". Kaikki päätetty: "Ei uusia".
function Summary({ list, states }) {
  const parts = Object.entries(states)
    .map(([key, [, , one, many]]) => ({ key, count: list.filter((item) => item.state === key).length, one, many }))
    .filter(({ count, one }) => count > 0 && one)
  return (
    <span>
      {parts.length === 0 && 'Ei uusia'}
      {parts.map(({ key, count, one, many }, n) => (
        <Fragment key={key}>
          {n > 0 && ' / '}
          <b>{number(count)}</b> {count === 1 ? one : many}
        </Fragment>
      ))}
    </span>
  )
}
