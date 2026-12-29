// Kuskien ja asiakkaiden toiveet ja pyynnöt, uusin ensin. Keksittyjä esimerkkejä,
// kunnes niitä voi lähettää sovelluksista. Tilinumeron ja muiden tietojen muutokset eivät
// ole täällä vaan Hakemuksissa, koska ne pitää hyväksyä.
// who, from: kuka lähetti. kind: Toive = ehdotus Bidropille, Pyyntö = lähettäjä odottaa, että jotain tehdään,
// Palaute = kerrottu ongelma
export const EXAMPLE_REQUESTS = [
  { id: 'p1', who: 'courier', from: 'sanna', kind: 'Pyyntö', title: 'Isompi lämpölaukku', time: 'Tänään 15.30', state: 'new', text: 'Isot pizzat eivät mahdu nykyiseen laukkuun. Voisinko saada isomman?' },
  { id: 'p2', who: 'courier', from: 'ville', kind: 'Pyyntö', title: 'Keikka puuttuu maksusta', time: 'Tänään 10.05', state: 'new', text: 'Ajoin 27.12. illalla yhden keikan, joka ei näy seuraavassa maksussa. Voitteko tarkistaa?' },
  { id: 'p3', who: 'courier', from: 'mikko', kind: 'Toive', title: 'Lisää ravintoloita Petoselle', time: 'Eilen 19.48', state: 'open', text: 'Petosella on usein hiljaista. Sinne kaivattaisiin lisää ravintoloita.' },
  { id: 'p4', who: 'courier', from: 'laura', kind: 'Toive', title: 'Pyörille omat reitit', time: '27.12.', state: 'done', text: 'Olisi hyvä, jos kartta näyttäisi pyöräilijälle pyörätiet eikä autoreittiä.' },
  { id: 'p5', who: 'courier', from: 'antti', kind: 'Pyyntö', title: 'Kuitti joulukuun maksusta', time: '22.12.', state: 'done', text: 'Tarvitsen kirjanpitoon kuitin 21.12. maksusta.' },
  { id: 'q1', who: 'customer', from: 'a5', kind: 'Pyyntö', title: 'Juoma puuttui tilauksesta', time: 'Tänään 17.12', state: 'new', text: 'Tilasin limonadin, mutta sitä ei ollut kassissa. Voinko saada siitä rahat takaisin?' },
  { id: 'q2', who: 'customer', from: 'a21', kind: 'Palaute', title: 'Ruoka oli kylmää', time: 'Eilen 20.15', state: 'open', text: 'Ruoka tuli ajallaan, mutta se oli jo kylmää.' },
  { id: 'q3', who: 'customer', from: 'a8', kind: 'Pyyntö', title: 'Väärä annos', time: '27.12.', state: 'done', text: 'Sain väärän annoksen. Tilasin pekoniburgerin, mutta sain kanaburgerin.' },
  { id: 'q4', who: 'customer', from: 'a30', kind: 'Toive', title: 'Lisää kasvisruokaa', time: '26.12.', state: 'done', text: 'Olisi kiva, jos ravintoloissa olisi enemmän kasvisvaihtoehtoja.' },
]

export const PATHS = { courier: '/kuskit', customer: '/asiakkaat', restaurant: '/ravintolat' }

export const isUndone = (request) => request.state !== 'done'
