import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { CUSTOMER } from './Badge.jsx'
import Facts, { Fact, NewAndOpen } from './Facts.jsx'
import Page from './Page.jsx'
import RequestRows from './RequestRows.jsx'
import Row from './Row.jsx'
import Tabs from './Tabs.jsx'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { dayOf, euro, euros, isRunning, number } from './orders.js'
import { isUndone } from './requests.js'
import './Customers.css'
import './Split.css'

const REQUESTS = { title: 'Pyynnöt', to: '/asiakkaat?nayta=pyynnot', empty: 'Ei toiveita tai pyyntöjä' }

const TABS = [
  { title: 'Kaikki', to: '/asiakkaat', empty: 'Ei vielä asiakkaita', has: (customer) => customer.state !== 'blocked' },
  { title: 'Uudet', to: '/asiakkaat?nayta=uudet', empty: 'Ei uusia asiakkaita tänään', has: (customer) => customer.state === 'new' },
  { title: 'Estetyt', to: '/asiakkaat?nayta=estetyt', empty: 'Ei estettyjä asiakkaita', has: (customer) => customer.state === 'blocked' },
  REQUESTS,
]

// Näin monta riviä kerrallaan.
const STEP = 20

function textOf(customer, today) {
  if (customer.state === 'blocked') return customer.reason
  const running = today.find(isRunning)
  if (running) return `Tilaus ${running.id} käynnissä`
  if (customer.orders === 0) return 'Ei vielä tilannut'
  return `${customer.orders} ${customer.orders === 1 ? 'tilaus' : 'tilausta'}, ${euro(customer.cents)}`
}

// Nimi, sähköposti tai puhelinnumero. Numeron voi kirjoittaa välilyönneillä tai ilman.
function matches({ name, email, phone }, search) {
  const text = search.trim().toLowerCase()
  const digits = text.replace(/[\s-]/g, '').replace(/^\+358/, '0')
  return `${name} ${email}`.toLowerCase().includes(text) || (/^\d+$/.test(digits) && phone.replaceAll(' ', '').includes(digits))
}

// search on ylempänä muistissa, jotta se säilyy, kun asiakkaan sivulta palataan.
export default function Customers({ customers, requests, orders = EXAMPLE_ORDERS, search, onSearch }) {
  const [params] = useSearchParams()
  const [shown, setShown] = useState(STEP)
  const open = TABS.find((tab) => tab.to.endsWith(`=${params.get('nayta')}`)) ?? TABS[0]
  const isAll = open === TABS[0]
  // Haku löytää myös estetyt.
  const list = isAll && search.trim() ? customers.filter((customer) => matches(customer, search)) : open === REQUESTS ? [] : customers.filter(open.has)
  const undone = requests.filter(isUndone)
  const active = customers.filter(TABS[0].has)
  const buyers = active.filter((customer) => customer.orders > 0)
  const again = buyers.filter((customer) => customer.orders > 1)
  const day = dayOf(orders)
  const todayCount = new Set(orders.filter((order) => order.state !== 'cancelled').map((order) => order.customer.id)).size
  const refunds = customers.reduce((sum, customer) => sum + customer.refunds, 0)
  const newCount = customers.filter(TABS[1].has).length
  const isSplit = isAll && undone.length > 0
  return (
    <Page title="Asiakkaat">
      <Facts>
        <Fact count={number(active.length)} name={active.length === 1 ? 'Käyttäjä' : 'Käyttäjää'}>
          <b>{newCount}</b> {newCount === 1 ? 'uusi' : 'uutta'} tänään
        </Fact>
        <Fact count={number(todayCount)} name="Tilasi tänään">
          <b>{day.count}</b> {day.count === 1 ? 'tilaus' : 'tilausta'}
        </Fact>
        <Fact count={`${buyers.length ? Math.round((again.length / buyers.length) * 100) : 0} %`} name="Tilannut uudelleen">
          <b>{number(again.length)}</b> {again.length === 1 ? 'asiakas' : 'asiakasta'}
        </Fact>
        <Fact count={euros(customers.reduce((sum, customer) => sum + customer.refundCents, 0))} name="Hyvitetty yhteensä">
          <b>{refunds}</b> {refunds === 1 ? 'hyvitys' : 'hyvitystä'}
        </Fact>
        <Fact count={undone.length} name="Odottaa vastausta">
          <NewAndOpen of={undone} />
        </Fact>
      </Facts>
      <Tabs label="Näytä asiakkaat" open={open.title} items={TABS.map((tab) => ({ ...tab, count: tab === REQUESTS ? undone.length : customers.filter(tab.has).length }))} />
      <div className={isSplit ? 'split' : undefined}>
        <div className="rows">
          {isAll && (
            <label className="search">
              <Search size={18} aria-hidden />
              <input
                type="search"
                aria-label="Hae asiakasta"
                placeholder="Nimi, puhelin tai sähköposti"
                autoComplete="off"
                value={search}
                onChange={(event) => {
                  onSearch(event.target.value)
                  setShown(STEP)
                }}
              />
            </label>
          )}
          {open === REQUESTS && requests.length > 0 ? (
            <RequestRows requests={requests} people={customers} />
          ) : list.length === 0 ? (
            <p>{isAll && search.trim() ? 'Asiakasta ei löytynyt' : open.empty}</p>
          ) : (
            <ul>
              {list.slice(0, shown).map((customer) => {
                const today = orders.filter((order) => order.customer.id === customer.id)
                return <Row key={customer.id} to={`/asiakkaat/${customer.id}`} title={customer.name} text={textOf(customer, today)} time={(customer.state !== 'blocked' && today[0]?.time) || customer.last} state={CUSTOMER[customer.state]} />
              })}
            </ul>
          )}
          {list.length > shown && (
            <button type="button" className="more" onClick={() => setShown(shown + STEP)}>
              Näytä lisää
            </button>
          )}
        </div>
        {isSplit && (
          <div className="rows">
            <h2>Toiveet ja pyynnöt</h2>
            <RequestRows requests={undone} people={customers} />
          </div>
        )}
      </div>
    </Page>
  )
}
