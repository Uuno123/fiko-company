import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Approval from './Approval.jsx'
import Approvals from './Approvals.jsx'
import Courier from './Courier.jsx'
import Couriers from './Couriers.jsx'
import Customer from './Customer.jsx'
import Customers from './Customers.jsx'
import Home from './Home.jsx'
import Order from './Order.jsx'
import Orders from './Orders.jsx'
import Request from './Request.jsx'
import Restaurant from './Restaurant.jsx'
import Restaurants from './Restaurants.jsx'
import Sidebar from './Sidebar.jsx'
import Support from './Support.jsx'
import { EXAMPLE_APPLICATIONS, isWaiting } from './applications.js'
import { EXAMPLE_CHATS, incomingChat } from './chats.js'
import { EXAMPLE_COURIERS, fromApplication } from './couriers.js'
import { EXAMPLE_CUSTOMERS } from './customers.js'
import { EXAMPLE_ORDERS } from './exampleOrders.js'
import { isRunning } from './orders.js'
import { EXAMPLE_REQUESTS } from './requests.js'
import { EXAMPLE_RESTAURANTS, fromLead } from './restaurants.js'

// Bidrop HQ: ylläpidon oma sivu, erillään asiakkaiden sivusta (käyttäjä 29.12.2026).
export default function App({ onSignOut }) {
  // Vain selaimen muistissa: päivitys palauttaa esimerkit.
  const [applications, setApplications] = useState(EXAMPLE_APPLICATIONS)
  const change = useCallback((id, changes) => setApplications((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item))), [])
  const [requests, setRequests] = useState(EXAMPLE_REQUESTS)
  const changeRequest = useCallback((id, changes) => setRequests((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item))), [])
  const [courierChanges, setCourierChanges] = useState({})
  const changeCourier = (id, changes) => setCourierChanges((all) => ({ ...all, [id]: { ...all[id], ...changes } }))
  const known = new Set(EXAMPLE_COURIERS.map((courier) => courier.id))
  const added = applications.filter((item) => item.kind === 'courier' && item.state === 'approved' && !known.has(item.id)).map(fromApplication)
  const couriers = [...EXAMPLE_COURIERS, ...added].map((courier) => ({ ...courier, ...courierChanges[courier.id] }))
  const [restaurantChanges, setRestaurantChanges] = useState({})
  const changeRestaurant = (id, changes) => setRestaurantChanges((all) => ({ ...all, [id]: { ...all[id], ...changes } }))
  const coming = applications.filter((item) => item.kind === 'restaurant' && item.state === 'approved').map(fromLead)
  const restaurants = [...EXAMPLE_RESTAURANTS, ...coming].map((restaurant) => ({ ...restaurant, ...restaurantChanges[restaurant.id] }))
  const [customers, setCustomers] = useState(EXAMPLE_CUSTOMERS)
  const changeCustomer = (id, changes) => setCustomers((list) => list.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  const [search, setSearch] = useState('')
  const requestsOf = (who) => requests.filter((request) => request.who === who)
  const [chats, setChats] = useState(EXAMPLE_CHATS)
  const changeChat = (id, changes) => setChats((list) => list.map((chat) => (chat.id === id ? { ...chat, ...changes } : chat)))
  const sendChat = (id, text) => setChats((list) => list.map((chat) => (chat.id === id ? { ...chat, state: 'open', messages: [...chat.messages, { mine: true, text, at: Date.now() }] } : chat)))
  // Esimerkki: uusi avunpyyntö saapuu 10 sekunnin päästä, oli mikä sivu tahansa auki.
  useEffect(() => {
    const timer = setTimeout(() => setChats((list) => [...list, incomingChat()]), 10000)
    return () => clearTimeout(timer)
  }, [])
  const waitingChats = chats.filter((chat) => chat.state === 'waiting').length
  // Odottavien määrä näkyy myös selaimen välilehdessä.
  useEffect(() => {
    document.title = waitingChats > 0 ? `(${waitingChats}) Bidrop HQ` : 'Bidrop HQ'
  }, [waitingChats])
  const support = <Support chats={chats} people={{ customer: customers, courier: couriers, restaurant: restaurants }} onSend={sendChat} onChange={changeChat} />
  const counts = { orders: EXAMPLE_ORDERS.filter(isRunning).length, approvals: applications.filter(isWaiting).length, chats: waitingChats }
  return (
    <BrowserRouter>
      <div className="app">
        <Sidebar counts={counts} onSignOut={onSignOut} />
        <Routes>
          <Route path="/" element={<Home applications={applications} couriers={couriers} restaurants={restaurants} customers={customers} />} />
          <Route path="/tilaukset" element={<Orders />} />
          <Route path="/tilaukset/:id" element={<Order />} />
          <Route path="/hakemukset" element={<Approvals applications={applications} />} />
          <Route path="/hakemukset/:id" element={<Approval applications={applications} onChange={change} />} />
          <Route path="/asiakaspalvelu" element={support} />
          <Route path="/asiakaspalvelu/:id" element={support} />
          <Route path="/kuskit" element={<Couriers couriers={couriers} requests={requestsOf('courier')} />} />
          <Route path="/kuskit/pyynnot/:id" element={<Request who="courier" requests={requests} people={couriers} onChange={changeRequest} />} />
          <Route path="/kuskit/:id" element={<Courier couriers={couriers} requests={requests} onChange={changeCourier} />} />
          <Route path="/ravintolat" element={<Restaurants restaurants={restaurants} />} />
          <Route path="/ravintolat/:id" element={<Restaurant restaurants={restaurants} onChange={changeRestaurant} />} />
          <Route path="/asiakkaat" element={<Customers customers={customers} requests={requestsOf('customer')} search={search} onSearch={setSearch} />} />
          <Route path="/asiakkaat/pyynnot/:id" element={<Request who="customer" requests={requests} people={customers} onChange={changeRequest} />} />
          <Route path="/asiakkaat/:id" element={<Customer customers={customers} requests={requests} onChange={changeCustomer} />} />
          {/* Muut sivut suunnitellaan yksi kerrallaan. */}
          <Route path="*" element={<main />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
