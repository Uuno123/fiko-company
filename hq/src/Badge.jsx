import { Bike, Store, UserRound } from 'lucide-react'
import './Badge.css'

// Tila: [nimi, väri, yksi, monta]. Kaksi viimeistä ovat otsikon alla olevaa
// yhteenvetoa varten ("2 uutta / 1 avattu"); ilman niitä tilaa ei lasketa siihen. Keltainen odottaa, sininen on työn alla, vihreä on
// kunnossa ja punainen on ongelma tai hylätty. Järjestys on myös listojen järjestys.
export const APPLICATION = {
  new: ['Uusi', 'yellow', 'uusi', 'uutta'],
  open: ['Avattu', 'blue', 'avattu', 'avattua'],
  approved: ['Hyväksytty', 'green'],
  rejected: ['Hylätty', 'red'],
}

export const ORDER = {
  late: ['Myöhässä', 'red', 'myöhässä', 'myöhässä'],
  searching: ['Etsii kuskia', 'yellow', 'etsii kuskia', 'etsii kuskia'],
  preparing: ['Valmistuu', 'blue', 'valmistuu', 'valmistuu'],
  delivering: ['Matkalla', 'green', 'matkalla', 'matkalla'],
  delivered: ['Toimitettu', 'green'],
  cancelled: ['Peruttu', 'red'],
}

export const COURIER = {
  online: ['Online', 'green'],
  offline: ['Offline', 'gray'],
  blocked: ['Estetty', 'red'],
}

export const RESTAURANT = {
  open: ['Auki', 'green'],
  closed: ['Kiinni', 'gray'],
  setup: ['Tulossa', 'yellow'],
}

// Tavallisella asiakkaalla ei ole merkkiä.
export const CUSTOMER = {
  new: ['Uusi', 'yellow'],
  blocked: ['Estetty', 'red'],
}

export const REQUEST = {
  new: ['Uusi', 'yellow', 'uusi', 'uutta'],
  open: ['Avattu', 'blue', 'avattu', 'avattua'],
  done: ['Hoidettu', 'green'],
}

export const CHAT = {
  waiting: ['Odottaa', 'yellow'],
  open: ['Kesken', 'blue'],
  done: ['Valmis', 'green'],
}

// Tilan mukaan: ongelmat ja sinua odottavat ensin, päätetyt viimeisenä.
export function byState(list, states) {
  const order = Object.keys(states)
  return [...list].sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))
}

export default function Badge({ state: [name, color] }) {
  return <span className={`badge badge--${color}`}>{name}</span>
}

const WHO = { customer: ['Asiakas', UserRound], courier: ['Kuski', Bike], restaurant: ['Ravintola', Store] }

// Kuka on kyseessä: sama kuvake kuin sivupalkissa.
export function Who({ who }) {
  const [name, Icon] = WHO[who]
  return (
    <span className="badge badge--who">
      <Icon aria-hidden="true" />
      {name}
    </span>
  )
}
