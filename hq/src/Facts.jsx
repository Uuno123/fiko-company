import { Link } from 'react-router-dom'
import './Facts.css'

// Isot luvut sivun yläreunassa: ensin olennaiset, vasta sitten tarkemmat tiedot
// (käyttäjä 29.12.2026). Luvut ovat viisi tai neljä (four).
export default function Facts({ four, children }) {
  return <ul className={four ? 'facts facts--four' : 'facts'}>{children}</ul>
}

// to: luku vie toiselle sivulle. children: tarkennus luvun alla.
export function Fact({ to, count, name, children }) {
  const Box = to ? Link : 'div'
  return (
    <li>
      <Box to={to}>
        <strong>{count}</strong>
        {name}
        <span>{children}</span>
      </Box>
    </li>
  )
}

export const Rating = ({ of: { rating, reviews } }) => (
  <Fact count={rating == null ? '–' : rating.toLocaleString('fi-FI', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} name="Arvosana">
    {reviews > 0 ? (
      <>
        <b>{reviews.toLocaleString('fi-FI')}</b> {reviews === 1 ? 'arvostelu' : 'arvostelua'}
      </>
    ) : (
      'Ei vielä arvosteluja'
    )}
  </Fact>
)

// "1 uusi / 2 avattua": montako listassa on vielä hoitamatta.
export function NewAndOpen({ of: list }) {
  const count = (state) => list.filter((item) => item.state === state).length
  return (
    <>
      <b>{count('new')}</b> {count('new') === 1 ? 'uusi' : 'uutta'} / <b>{count('open')}</b> {count('open') === 1 ? 'avattu' : 'avattua'}
    </>
  )
}
