import { useSearchParams } from 'react-router-dom'
import Facts, { Fact } from './Facts.jsx'
import OrderRows from './OrderRows.jsx'
import Page from './Page.jsx'
import Tabs from './Tabs.jsx'
import { byState, ORDER } from './Badge.jsx'
import { EXAMPLE_ORDERS, SERVICE_CENTS } from './exampleOrders.js'
import { dayOf, deliveryMinutes, euros, isRunning, number } from './orders.js'

const TABS = [
  { to: '/tilaukset', title: 'Käynnissä', empty: 'Ei tilauksia käynnissä', has: isRunning },
  { to: '/tilaukset?nayta=valmiit', title: 'Valmiit', empty: 'Ei valmiita tilauksia tänään', has: (order) => order.state === 'delivered' },
  { to: '/tilaukset?nayta=perutut', title: 'Perutut', empty: 'Ei peruttuja tilauksia tänään', has: (order) => order.state === 'cancelled' },
]

export default function Orders({ orders = EXAMPLE_ORDERS }) {
  const [params] = useSearchParams()
  const open = TABS.find((tab) => tab.title.toLowerCase() === params.get('nayta')) ?? TABS[0]
  const list = byState(orders.filter(open.has), ORDER)
  const day = dayOf(orders)
  const inState = (state) => orders.filter((order) => order.state === state)
  const late = inState('late')
  const minutes = deliveryMinutes(orders)
  return (
    <Page title="Tilaukset">
      <Facts>
        <Fact count={number(day.count)} name={day.count === 1 ? 'Tilaus tänään' : 'Tilausta tänään'}>
          <b>{day.running}</b> käynnissä / <b>{day.count - day.running}</b> valmista
        </Fact>
        <Fact count={number(late.length)} name="Myöhässä nyt">
          {late.length === 0 ? (
            'Kaikki ajallaan'
          ) : (
            <>
              Enintään <b>{Math.max(...late.map((order) => order.lateMinutes))} min</b>
            </>
          )}
        </Fact>
        <Fact count={number(inState('searching').length)} name="Etsii kuskia">
          <b>{inState('cancelled').length}</b> peruttu tänään
        </Fact>
        <Fact count={minutes == null ? '–' : `${minutes} min`} name="Toimitusaika">
          Keskimäärin tänään
        </Fact>
        <Fact count={euros(day.food)} name="Myynti tänään">
          <b>{euros(day.count * SERVICE_CENTS)}</b> Bidropille
        </Fact>
      </Facts>
      <Tabs label="Näytä tilaukset" open={open.title} items={TABS.map((tab) => ({ ...tab, count: orders.filter(tab.has).length }))} />
      <div className="rows">{list.length === 0 ? <p>{open.empty}</p> : <OrderRows orders={list} />}</div>
    </Page>
  )
}
