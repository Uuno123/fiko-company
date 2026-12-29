import { useSearchParams } from 'react-router-dom'
import { COURIER } from './Badge.jsx'
import CourierMap from './CourierMap.jsx'
import Facts, { Fact, Rating } from './Facts.jsx'
import Page from './Page.jsx'
import RequestRows from './RequestRows.jsx'
import Row from './Row.jsx'
import Tabs from './Tabs.jsx'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { average, dayOf, euro, euros, isRunning, number } from './orders.js'
import { isUndone } from './requests.js'
import './Split.css'

export const COURIER_TABS = [
  { state: 'online', title: 'Online', to: '/kuskit', empty: 'Kukaan ei ole nyt ajossa' },
  { state: 'offline', title: 'Offline', to: '/kuskit?nayta=offline', empty: 'Kaikki kuskit ovat ajossa' },
  { state: 'blocked', title: 'Estetyt', to: '/kuskit?nayta=estetyt', empty: 'Ei estettyjä kuskeja' },
]

const REQUEST_TAB = { state: 'requests', title: 'Pyynnöt', to: '/kuskit?nayta=pyynnot', empty: 'Ei toiveita tai pyyntöjä' }

const TABS = [...COURIER_TABS, REQUEST_TAB]

export const gigOf = (courier, orders) => orders.find((order) => isRunning(order) && order.courier?.id === courier.id)

function textOf(courier, orders) {
  if (courier.state === 'blocked') return courier.reason
  if (courier.state === 'offline') return `${courier.vehicle}, ${courier.city}`
  return `${courier.vehicle}, ${doing(courier, orders).toLowerCase()}`
}

function doing(courier, orders) {
  const gig = gigOf(courier, orders)
  return gig ? `Tilaus ${gig.id}` : 'Vapaana'
}

export default function Couriers({ couriers, requests, orders = EXAMPLE_ORDERS }) {
  const [params] = useSearchParams()
  const open = TABS.find((tab) => tab.to.endsWith(`=${params.get('nayta')}`)) ?? TABS[0]
  const list = couriers.filter((courier) => courier.state === open.state)
  const undone = requests.filter(isUndone)
  // Kuski ilman sijaintia näkyy vain listassa.
  const pins = couriers.filter((courier) => courier.state === 'online' && courier.lat != null).map((courier) => ({ id: courier.id, name: courier.name, text: doing(courier, orders), lat: courier.lat, lng: courier.lng }))
  const hasMap = open.state === 'online' && pins.length > 0
  const active = couriers.filter((courier) => courier.state !== 'blocked')
  const online = active.filter((courier) => courier.state === 'online').length
  const gigs = orders.filter((order) => order.courier)
  const day = dayOf(gigs)
  const earned = gigs.reduce((sum, order) => sum + order.deliveryCents, 0)
  return (
    <Page title="Kuskit">
      <Facts>
        <Fact count={number(active.length)} name={active.length === 1 ? 'Kuski' : 'Kuskia'}>
          <b>{online}</b> online / <b>{active.length - online}</b> offline
        </Fact>
        <Fact count={number(day.count)} name={day.count === 1 ? 'Keikka tänään' : 'Keikkaa tänään'}>
          <b>{day.running}</b> käynnissä / <b>{day.count - day.running}</b> valmista
        </Fact>
        <Fact count={euros(earned)} name="Kuljetuksista tänään">
          <b>{euro(day.count ? earned / day.count : 0)}</b> / keikka
        </Fact>
        <Rating of={average(active)} />
        <Fact count={euros(couriers.reduce((sum, courier) => sum + courier.nextCents, 0))} name="Maksetaan kuskeille">
          Maanantaina <b>4.1.</b>
        </Fact>
      </Facts>
      <Tabs label="Näytä kuskit" open={open.title} items={TABS.map((tab) => ({ ...tab, count: tab === REQUEST_TAB ? undone.length : couriers.filter((courier) => courier.state === tab.state).length }))} />
      <div className={hasMap ? 'split' : undefined}>
        <div>
          <div className="rows">
            {open === REQUEST_TAB && requests.length > 0 ? (
              <RequestRows requests={requests} people={couriers} />
            ) : open === REQUEST_TAB || list.length === 0 ? (
              <p>{open.empty}</p>
            ) : (
              <ul>
                {list.map((courier) => (
                  <Row key={courier.id} to={`/kuskit/${courier.id}`} title={courier.name} text={textOf(courier, orders)} time={courier.seen} state={COURIER[courier.state]} />
                ))}
              </ul>
            )}
          </div>
          {hasMap && undone.length > 0 && (
            <div className="rows">
              <h2>Toiveet ja pyynnöt</h2>
              <RequestRows requests={undone} people={couriers} />
            </div>
          )}
        </div>
        {hasMap && (
          <div className="map-box">
            <CourierMap pins={pins} />
          </div>
        )}
      </div>
    </Page>
  )
}
