import { APPLICATION } from './Badge.jsx'
import Row from './Row.jsx'

export default function ApplicationRows({ items }) {
  return (
    <ul>
      {items.map((item) => (
        <Row key={item.id} to={`/hakemukset/${item.id}`} title={item.name} text={item.text} time={item.time} state={APPLICATION[item.state]} />
      ))}
    </ul>
  )
}
