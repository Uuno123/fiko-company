import { ORDER } from './Badge.jsx'
import Row from './Row.jsx'
import { orderText } from './orders.js'

export default function OrderRows({ orders, textOf = orderText, nameOf = (order) => order.restaurant.name }) {
  return (
    <ul>
      {orders.map((order) => (
        <Row key={order.id} to={`/tilaukset/${order.id}`} title={`${order.id} ${nameOf(order)}`} text={textOf(order)} time={order.time} state={ORDER[order.state]} />
      ))}
    </ul>
  )
}
