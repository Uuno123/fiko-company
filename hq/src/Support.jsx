import { useEffect, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { CHAT, Who } from './Badge.jsx'
import Chat from './Chat.jsx'
import Facts, { Fact } from './Facts.jsx'
import Page from './Page.jsx'
import Row from './Row.jsx'
import Tabs from './Tabs.jsx'
import { clock, inOrder, last, minutesSince, replyMinutes, waitingSince } from './chats.js'
import './Support.css'

const TABS = [
  { title: 'Avoimet', to: '/asiakaspalvelu', empty: 'Kukaan ei odota apua', has: (chat) => chat.state !== 'done' },
  { title: 'Valmiit', to: '/asiakaspalvelu?nayta=valmiit', empty: 'Ei valmiita keskusteluja', has: (chat) => chat.state === 'done' },
]

// Keskustelut vasemmalla ja avattu oikealla. people: { customer, courier, restaurant }.
// onSend(id, teksti) lähettää vastauksen, onChange(id, muutokset) vaihtaa tilan.
export default function Support({ chats, people, onSend, onChange }) {
  const { id } = useParams()
  const [params] = useSearchParams()
  // Keskeneräinen vastaus säilyy, kun käy välillä toisessa keskustelussa.
  const [drafts, setDrafts] = useState({})
  // Odotusajat kuluvat, vaikka sivulla ei tapahdu mitään.
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])

  const chat = chats.find((item) => item.id === id)
  const open = chat ? TABS.find((tab) => tab.has(chat)) : params.get('nayta') === 'valmiit' ? TABS[1] : TABS[0]
  const list = inOrder(chats.filter(open.has))
  const nameOf = ({ who, from }) => people[who].find((person) => person.id === from)?.name ?? 'Poistettu tili'
  // Sivu avaa heti sen, joka on odottanut kauimmin.
  if (!chat && list.length > 0) return <Navigate replace to={`/asiakaspalvelu/${list[0].id}`} />

  const waiting = chats.filter((item) => item.state === 'waiting')
  const half = chats.filter((item) => item.state === 'open').length
  const done = chats.filter(TABS[1].has).length
  const minutes = replyMinutes(chats)
  return (
    <Page title="Asiakaspalvelu">
      <Facts four>
        <Fact count={waiting.length} name="Odottaa vastausta">
          {waiting.length === 0 ? (
            'Kaikille on vastattu'
          ) : (
            <>
              Pisin odotus <b>{minutesSince(Math.min(...waiting.map(waitingSince)), now)} min</b>
            </>
          )}
        </Fact>
        <Fact count={half} name="Kesken">
          Vastattu, ei vielä valmis
        </Fact>
        <Fact count={minutes == null ? '–' : `${minutes} min`} name="Vastausaika">
          Keskimäärin tänään
        </Fact>
        <Fact count={done} name="Valmista tänään">
          <b>{chats.length}</b> {chats.length === 1 ? 'keskustelu' : 'keskustelua'} yhteensä
        </Fact>
      </Facts>
      <Tabs label="Näytä keskustelut" open={open.title} items={TABS.map((tab) => ({ ...tab, count: chats.filter(tab.has).length }))} />
      {list.length === 0 ? (
        <div className="rows">
          <p>{open.empty}</p>
        </div>
      ) : (
        <div className="support">
          <div className="rows support__list">
            <ul>
              {list.map((item) => (
                <Row
                  key={item.id}
                  to={`/asiakaspalvelu/${item.id}`}
                  active={item.id === id}
                  title={nameOf(item)}
                  text={
                    <span className="support__text">
                      <Who who={item.who} />
                      <span>
                        {last(item).mine && 'Sinä: '}
                        {last(item).text}
                      </span>
                    </span>
                  }
                  time={item.state === 'waiting' ? `${minutesSince(waitingSince(item), now)} min` : clock(last(item).at)}
                  state={CHAT[item.state]}
                />
              ))}
            </ul>
          </div>
          <Chat
            key={id}
            chat={chat}
            person={people[chat.who].find((person) => person.id === chat.from)}
            draft={drafts[id] ?? ''}
            onDraft={(text) => setDrafts((all) => ({ ...all, [id]: text }))}
            onSend={(text) => onSend(id, text)}
            onChange={(changes) => onChange(id, changes)}
          />
        </div>
      )}
    </Page>
  )
}
