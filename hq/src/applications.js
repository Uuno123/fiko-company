// Hyväksyttävät asiat, uusin ensin. Keksittyjä esimerkkejä, kunnes HQ hakee
// oikeat tietokannasta.
//
// kind: courier = kuskin hakemus, restaurant = ravintolan hakemus, change = tiedon muutos
// state: new = ei vielä avattu, open = avattu mutta päätöstä ei ole, approved ja rejected = päätetty
// cells: tiedot sivun yläreunassa. docs: [{ name, hint, state }], state: sent = kuva on
// lähetetty, missing = puuttuu, asked = uusi kuva on pyydetty
export const EXAMPLE_APPLICATIONS = [
  {
    id: 'k1',
    kind: 'courier',
    name: 'Onni Lehtonen',
    text: 'Auto, Kuopio',
    time: 'Tänään 9.12',
    state: 'new',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0193', phone: true, text: 'onni@example.com' },
      { label: 'Kulkuneuvo', name: 'Auto', text: 'Kuopio' },
      { label: 'Laskutus', name: 'Oma yritys', text: 'FI33 5710 0420 0118 60' },
    ],
    docs: [
      { name: 'Henkilökortti', hint: 'Tarkista nimi ja voimassaolo', state: 'sent' },
      { name: 'Ajokortti', hint: 'Tarkista luokka ja voimassaolo', state: 'sent' },
      { name: 'Pankkitodiste', hint: 'Tarkista nimi ja tilinumero', state: 'sent' },
    ],
  },
  {
    id: 'k2',
    kind: 'courier',
    name: 'Veera Laine',
    text: 'Sähköpyörä, Kuopio',
    time: 'Eilen 18.40',
    state: 'new',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0136', phone: true, text: 'veera@example.com' },
      { label: 'Kulkuneuvo', name: 'Sähköpyörä', text: 'Kuopio' },
      { label: 'Laskutus', name: 'Kevytyrittäjä', text: 'FI72 4405 2020 0360 18' },
    ],
    docs: [{ name: 'Henkilökortti', hint: 'Tarkista nimi ja voimassaolo', state: 'sent' }],
  },
  {
    id: 'k4',
    kind: 'courier',
    name: 'Iida Manninen',
    text: 'Polkupyörä, Kuopio',
    time: 'Eilen 10.22',
    state: 'approved',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0174', phone: true, text: 'iida@example.com' },
      { label: 'Kulkuneuvo', name: 'Polkupyörä', text: 'Kuopio' },
      { label: 'Laskutus', name: 'Kevytyrittäjä', text: 'FI18 1112 3000 4488 41' },
    ],
    docs: [{ name: 'Henkilökortti', hint: 'Tarkista nimi ja voimassaolo', state: 'sent' }],
  },
  {
    id: 'k3',
    kind: 'courier',
    name: 'Tuomas Rissanen',
    text: 'Mopo, Siilinjärvi',
    time: '27.12.',
    state: 'open',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0159', phone: true, text: 'tuomas@example.com' },
      { label: 'Kulkuneuvo', name: 'Mopo', text: 'Siilinjärvi' },
      { label: 'Laskutus', name: 'Kevytyrittäjä', text: 'FI90 5600 0520 3311 05' },
    ],
    docs: [
      { name: 'Henkilökortti', hint: 'Tarkista nimi ja voimassaolo', state: 'sent' },
      { name: 'Ajokortti', hint: 'Tarkista luokka ja voimassaolo', state: 'missing' },
    ],
  },
  {
    id: 'k5',
    kind: 'courier',
    name: 'Jere Kallio',
    text: 'Auto, Iisalmi',
    time: '23.12.',
    state: 'rejected',
    reason: 'Bidrop ei toimi vielä Iisalmessa.',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0127', phone: true, text: 'jere@example.com' },
      { label: 'Kulkuneuvo', name: 'Auto', text: 'Iisalmi' },
      { label: 'Laskutus', name: 'Kevytyrittäjä', text: 'FI44 4730 1200 0561 77' },
    ],
    docs: [
      { name: 'Henkilökortti', hint: 'Tarkista nimi ja voimassaolo', state: 'sent' },
      { name: 'Ajokortti', hint: 'Tarkista luokka ja voimassaolo', state: 'sent' },
    ],
  },
  {
    id: 'r1',
    kind: 'restaurant',
    name: 'Nuudelibaari Haru',
    text: 'Noora Lampi, 100–300 tilausta / kk',
    time: 'Tänään 11.40',
    state: 'new',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0176', phone: true, text: 'haru@example.com' },
      { label: 'Yhteyshenkilö', name: 'Noora Lampi' },
      { label: 'Tilauksia kuukaudessa', name: '100–300', text: 'Ravintolan oma arvio' },
    ],
  },
  {
    id: 'r2',
    kind: 'restaurant',
    name: 'Ravintola Satamatupa',
    text: 'Kari Oksanen, alle 100 tilausta / kk',
    time: 'Eilen 15.05',
    state: 'open',
    notes: 'Soitettu 29.12. Kari lähettää ruokalistan tällä viikolla.',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0182', phone: true, text: 'satamatupa@example.com' },
      { label: 'Yhteyshenkilö', name: 'Kari Oksanen' },
      { label: 'Tilauksia kuukaudessa', name: 'Alle 100', text: 'Ravintolan oma arvio' },
    ],
  },
  {
    id: 'r3',
    kind: 'restaurant',
    name: 'Kahvila Puistonkulma',
    text: 'Riikka Holm, alle 100 tilausta / kk',
    time: '22.12.',
    state: 'approved',
    cells: [
      { label: 'Yhteystiedot', name: '040 555 0121', phone: true, text: 'puistonkulma@example.com' },
      { label: 'Yhteyshenkilö', name: 'Riikka Holm' },
      { label: 'Tilauksia kuukaudessa', name: 'Alle 100', text: 'Ravintolan oma arvio' },
    ],
  },
  {
    id: 'm1',
    kind: 'change',
    name: 'Mikko Savolainen',
    text: 'Kuski, tilinumeron muutos',
    time: 'Tänään 8.05',
    state: 'new',
    cells: [
      { label: 'Kuski', name: '040 555 0167', phone: true, text: 'Syy: vaihdoin pankkia' },
      { label: 'Tilinumero nyt', name: 'FI42 5000 1510 0000 23' },
      { label: 'Uusi tilinumero', name: 'FI79 4405 2020 0360 82' },
    ],
    docs: [{ name: 'Pankkitodiste', hint: 'Soita ja varmista uusi numero ennen kuin hyväksyt', state: 'sent' }],
  },
  {
    id: 'm2',
    kind: 'change',
    name: 'Kickin Korean',
    text: 'Ravintola, osoitteen muutos',
    time: 'Eilen 13.30',
    state: 'open',
    cells: [
      { label: 'Ravintola', name: '017 555 0134', phone: true, text: 'Syy: muutamme isompaan tilaan 11.1.' },
      { label: 'Osoite nyt', name: 'Neulamäentie 12, Kuopio' },
      { label: 'Uusi osoite', name: 'Neulamäentie 18, Kuopio' },
    ],
    docs: [{ name: 'Elintarvikeilmoitus', hint: 'Tarkista, että siinä on uusi osoite', state: 'sent' }],
  },
]

export const isWaiting = (item) => item.state === 'new' || item.state === 'open'

export const ofKind = (list, kind) => list.filter((item) => item.kind === kind)
