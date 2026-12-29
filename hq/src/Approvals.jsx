import { Fragment } from 'react'
import { useSearchParams } from 'react-router-dom'
import ApplicationRows from './ApplicationRows.jsx'
import { APPLICATION, byState } from './Badge.jsx'
import Facts, { Fact, NewAndOpen } from './Facts.jsx'
import Page from './Page.jsx'
import Tabs from './Tabs.jsx'
import { isWaiting, ofKind } from './applications.js'

export const APPROVAL_TABS = [
  { kind: 'courier', title: 'Kuskit', to: '/hakemukset', empty: 'Ei kuskien hakemuksia' },
  { kind: 'restaurant', title: 'Ravintolat', to: '/hakemukset?nayta=ravintolat', empty: 'Ei ravintoloiden hakemuksia' },
  { kind: 'change', title: 'Muutokset', to: '/hakemukset?nayta=muutokset', empty: 'Ei muutospyyntöjä' },
]

const KINDS = { courier: ['kuski', 'kuskia'], restaurant: ['ravintola', 'ravintolaa'], change: ['muutos', 'muutosta'] }

// "1 kuski / 2 ravintolaa": keistä luku koostuu.
function kindsOf(list) {
  const parts = Object.entries(KINDS).map(([kind, words]) => [ofKind(list, kind).length, words]).filter(([count]) => count > 0)
  if (parts.length === 0) return 'Ei yhtään'
  return parts.map(([count, [one, many]], n) => (
    <Fragment key={one}>
      {n > 0 && ' / '}
      <b>{count}</b> {count === 1 ? one : many}
    </Fragment>
  ))
}

// Välilehden luku on vain ne, jotka odottavat päätöstä. Päätetyt ovat listan lopussa.
export default function Approvals({ applications }) {
  const [params] = useSearchParams()
  const open = APPROVAL_TABS.find((tab) => tab.title.toLowerCase() === params.get('nayta')) ?? APPROVAL_TABS[0]
  const list = byState(ofKind(applications, open.kind), APPLICATION)
  const inState = (state) => applications.filter((item) => item.state === state)
  const missing = applications.filter((item) => isWaiting(item) && item.docs?.some((doc) => doc.state !== 'sent'))
  return (
    <Page title="Hakemukset">
      <Facts four>
        <Fact count={applications.filter(isWaiting).length} name="Odottaa päätöstä">
          <NewAndOpen of={applications} />
        </Fact>
        <Fact count={missing.length} name="Dokumentti puuttuu">
          {kindsOf(missing)}
        </Fact>
        <Fact count={inState('approved').length} name="Hyväksytty">
          {kindsOf(inState('approved'))}
        </Fact>
        <Fact count={inState('rejected').length} name="Hylätty">
          {kindsOf(inState('rejected'))}
        </Fact>
      </Facts>
      <Tabs label="Näytä hakemukset" open={open.title} items={APPROVAL_TABS.map((tab) => ({ ...tab, count: ofKind(applications, tab.kind).filter(isWaiting).length }))} />
      <div className="rows">{list.length === 0 ? <p>{open.empty}</p> : <ApplicationRows items={list} />}</div>
    </Page>
  )
}
