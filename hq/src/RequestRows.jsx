import { byState, REQUEST } from './Badge.jsx'
import Row from './Row.jsx'
import { PATHS } from './requests.js'

// people: joukko, josta lähettäjän nimi löytyy. Hänen omalla sivulla nimeä ei toisteta.
export default function RequestRows({ requests, people }) {
  return (
    <ul>
      {byState(requests, REQUEST).map(({ id, who, from, kind, title, time, state }) => (
        <Row key={id} to={`${PATHS[who]}/pyynnot/${id}`} title={title} text={people ? `${kind}, ${people.find((item) => item.id === from)?.name}` : kind} time={time} state={REQUEST[state]} />
      ))}
    </ul>
  )
}
