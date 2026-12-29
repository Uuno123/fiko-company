import { RESTAURANTS } from './exampleOrders.js'

// Bidropin ravintolat. Keksittyjä esimerkkejä, kunnes HQ hakee oikeat tietokannasta.
// state: open, closed, setup = hyväksytty, mutta ei vielä näy asiakkaille
// hours: milloin auki nyt tai seuraavaksi. nextCents: seuraava maksu.
// todo (vain setup): [asia, valmis]
const restaurant = (n, rest) => ({ ...RESTAURANTS[n], ...rest })

export const EXAMPLE_RESTAURANTS = [
  restaurant(0, { state: 'open', hours: 'Auki 21.00 asti', since: '2.11.2026', contact: 'Mari Tolonen', contactPhone: '040 555 0201', email: 'itsudemo@example.com', iban: 'FI20 3131 3001 0000 11', business: '0000101-1', rating: 4.8, reviews: 214, nextCents: 31240, week: [['Ma–To', '10.30–21.00'], ['Pe–La', '10.30–22.00'], ['Su', '12.00–20.00']] }),
  restaurant(1, { state: 'open', hours: 'Auki 22.00 asti', since: '2.11.2026', contact: 'Juho Kettunen', contactPhone: '040 555 0202', email: 'kickin@example.com', iban: 'FI20 3131 3001 0000 22', business: '0000102-2', rating: 4.7, reviews: 168, nextCents: 27890, week: [['Ma–To', '11.00–22.00'], ['Pe–La', '11.00–23.00'], ['Su', '12.00–21.00']] }),
  restaurant(2, { state: 'open', hours: 'Auki 23.00 asti', since: '9.11.2026', contact: 'Teemu Asikainen', contactPhone: '040 555 0203', email: 'talli@example.com', iban: 'FI20 3131 3001 0000 33', business: '0000103-3', rating: 4.5, reviews: 131, nextCents: 24415, week: [['Ma–To', '11.00–23.00'], ['Pe–La', '11.00–2.00'], ['Su', '12.00–22.00']] }),
  { id: 'pizzeria', name: 'Pizzeria Aalto', address: 'Haapaniemenkatu 20, Kuopio', phone: '017 555 0163', state: 'open', hours: 'Auki 21.00 asti', since: '1.12.2026', contact: 'Sari Leinonen', contactPhone: '040 555 0204', email: 'aalto@example.com', iban: 'FI20 3131 3001 0000 44', business: '0000104-4', rating: 4.6, reviews: 38, nextCents: 6120, week: [['Ti–Su', '15.00–21.00'], ['Ma', 'Kiinni']] },
  { id: 'lounas', name: 'Lounas Väinölä', address: 'Vuorikatu 9, Kuopio', phone: '017 555 0172', state: 'closed', hours: 'Avaa huomenna 10.30', since: '16.11.2026', contact: 'Pirjo Väinölä', contactPhone: '040 555 0205', email: 'lounas@example.com', iban: 'FI20 3131 3001 0000 55', business: '0000105-5', rating: 4.4, reviews: 52, nextCents: 8350, week: [['Ma–Pe', '10.30–15.00'], ['La–Su', 'Kiinni']] },
  { id: 'kielo', name: 'Sushi Kielo', address: 'Kirjastokatu 3, Kuopio', phone: '017 555 0185', state: 'closed', hours: 'Avaa huomenna 11.00', since: '23.11.2026', contact: 'Hanna Miinala', contactPhone: '040 555 0206', email: 'kielo@example.com', iban: 'FI20 3131 3001 0000 66', business: '0000106-6', rating: 4.9, reviews: 47, nextCents: 11780, week: [['Ke–Su', '11.00–20.00'], ['Ma–Ti', 'Kiinni']] },
]

// Juuri hyväksytty ravintola odottaa, että sen tiedot ovat valmiit.
export function fromLead({ id, name, notes, cells: [contact, person] }) {
  return {
    id, name, notes, contact: person.name, contactPhone: contact.name, email: contact.text,
    state: 'setup', hours: 'Ei vielä avattu', rating: null, reviews: 0, nextCents: 0,
    todo: [['Osoite ja puhelin', false], ['Tilinumero ja Y-tunnus', false], ['Ruokalista ja kuvat', false], ['Aukioloajat', false]],
  }
}
