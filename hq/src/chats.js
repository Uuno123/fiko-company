// Asiakaspalvelun keskustelut. Keksittyjä esimerkkejä, kunnes asiakkaat, kuskit ja
// ravintolat voivat kirjoittaa omista sovelluksistaan.
//
// who, from: kuka pyytää apua. order: tilaus, jota asia koskee.
// state: waiting = odottaa vastausta, open = vastattu, mutta kesken, done = valmis
// messages: [{ mine, text, at }], mine = Bidropin vastaus
const START = Date.now()
const said = (ago, text) => ({ text, at: START - ago * 60000 })
const replied = (ago, text) => ({ mine: true, text, at: START - ago * 60000 })

export const EXAMPLE_CHATS = [
  { id: 'c1', who: 'customer', from: 'a1', order: '0148', state: 'waiting', messages: [said(9, 'Hei! Tilaukseni piti tulla jo vartti sitten. Missä se on?'), said(8, 'Kartalla kuski ei ole liikkunut hetkeen.')] },
  { id: 'c2', who: 'courier', from: 'sanna', order: '0148', state: 'waiting', messages: [said(3, 'Olen ovella, mutta ovikoodi ei toimi eikä asiakas vastaa. Mitä teen?')] },
  { id: 'c3', who: 'restaurant', from: 'talli', state: 'open', messages: [said(26, 'Hei, pekoni loppui. Miten saan pekoniburgerin pois listalta?'), replied(24, 'Hei! Otan sen pois listalta nyt. Kerro, kun pekonia on taas.'), said(23, 'Kiitos! Huomenna pitäisi tulla lisää.'), replied(22, 'Hyvä, kysyn sinulta huomenna.')] },
  { id: 'c4', who: 'customer', from: 'a7', state: 'done', messages: [said(131, 'Voinko maksaa käteisellä?'), replied(128, 'Hei! Käteisellä ei voi maksaa, mutta kortti käy.'), said(127, 'Selvä, kiitos!')] },
  { id: 'c5', who: 'courier', from: 'elias', state: 'done', messages: [said(205, 'Milloin tämän viikon maksu tulee tilille?'), replied(204, 'Hei! Maksamme sen maanantaina 4.1.'), said(203, 'Kiitos!')] },
]

// Uusi keskustelu, joka saapuu hetken päästä: näin sivu toimii, kun joku pyytää apua.
export const incomingChat = () => ({ id: 'c6', who: 'customer', from: 'a3', order: '0150', state: 'waiting', messages: [{ text: 'Hei! Tilasin juuri, mutta kuskia ei löydy. Kauanko tässä yleensä menee?', at: Date.now() }] })

export const last = (chat) => chat.messages.at(-1)

// Mistä asti on odotettu: ensimmäinen viesti, johon ei ole vastattu.
export const waitingSince = ({ messages }) => messages[messages.findLastIndex((message) => message.mine) + 1]?.at ?? messages.at(-1).at

// Kauimmin odottanut ensin, sitten kesken olevat ja valmiit, uusin ensin.
const ORDER = ['waiting', 'open', 'done']
export const inOrder = (chats) => [...chats].sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || (a.state === 'waiting' ? waitingSince(a) - waitingSince(b) : last(b).at - last(a).at))

// Keskimääräinen aika ensimmäisestä viestistä ensimmäiseen vastaukseen, minuutteina.
export function replyMinutes(chats) {
  const times = chats.map(({ messages }) => [messages[0], messages.find((message) => message.mine)]).filter(([, reply]) => reply).map(([first, reply]) => reply.at - first.at)
  return times.length ? Math.round(times.reduce((sum, time) => sum + time, 0) / times.length / 60000) : null
}

export const clock = (at) => `${new Date(at).getHours()}.${String(new Date(at).getMinutes()).padStart(2, '0')}`

export const minutesSince = (at, now) => Math.max(0, Math.floor((now - at) / 60000))
