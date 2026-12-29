// Hyväksytyt kuskit. Keksittyjä esimerkkejä, kunnes HQ hakee oikeat tietokannasta.
// state: online = ajossa juuri nyt, offline, blocked = estetty (reason kertoo miksi)
// lat, lng: sijainti, jonka kuskin sovellus lähettää ajon aikana
// seen: milloin tila alkoi. nextCents: seuraava maksu.
const courier = (id, name, vehicle, phone, rest) => ({ id, name, vehicle, phone: `040 555 ${phone}`, email: `${id}@example.com`, city: 'Kuopio', billing: 'Kevytyrittäjä', state: 'offline', rating: null, reviews: 0, gigs: 0, nextCents: 0, ...rest })

export const EXAMPLE_COURIERS = [
  courier('sanna', 'Sanna Koivisto', 'Auto', '0142', { state: 'online', seen: 'Online 16.05 alkaen', lat: 62.8802, lng: 27.6655, since: '3.11.2026', gigs: 212, rating: 4.9, reviews: 120, nextCents: 22095, iban: 'FI21 1234 5600 0007 85' }),
  courier('mikko', 'Mikko Savolainen', 'Sähköpyörä', '0167', { state: 'online', seen: 'Online 17.20 alkaen', lat: 62.8868, lng: 27.6212, since: '12.11.2026', gigs: 148, rating: 4.8, reviews: 80, nextCents: 16840, iban: 'FI42 5000 1510 0000 23' }),
  courier('elias', 'Elias Heikkinen', 'Polkupyörä', '0118', { seen: 'Viimeksi tänään 17.25', since: '1.12.2026', gigs: 39, rating: 4.7, reviews: 20, nextCents: 7420, billing: 'Oma yritys', iban: 'FI56 4055 0012 3456 70' }),
  courier('noora', 'Noora Pitkänen', 'Auto', '0108', { seen: 'Viimeksi tänään 13.40', since: '5.11.2026', gigs: 96, rating: 4.9, reviews: 50, nextCents: 9860, iban: 'FI10 2000 1800 0045 11' }),
  courier('ville', 'Ville Räsänen', 'Mopo', '0113', { seen: 'Viimeksi eilen 21.10', since: '9.11.2026', gigs: 121, rating: 4.6, reviews: 70, nextCents: 13275, iban: 'FI11 2000 1800 0045 22' }),
  courier('laura', 'Laura Hirvonen', 'Sähköpyörä', '0125', { seen: 'Viimeksi eilen 20.35', since: '16.11.2026', gigs: 74, rating: 4.9, reviews: 40, nextCents: 8130, iban: 'FI12 2000 1800 0045 33' }),
  courier('k4', 'Iida Manninen', 'Polkupyörä', '0174', { email: 'iida@example.com', seen: 'Ei vielä ajanut', since: '28.12.2026', iban: 'FI18 1112 3000 4488 41' }),
  courier('antti', 'Antti Kokkonen', 'Auto', '0130', { seen: 'Viimeksi 27.12.', since: '4.11.2026', gigs: 158, rating: 4.8, reviews: 90, nextCents: 10445, billing: 'Oma yritys', iban: 'FI13 2000 1800 0045 44' }),
  courier('sofia', 'Sofia Väisänen', 'Polkupyörä', '0133', { seen: 'Viimeksi 27.12.', since: '20.11.2026', gigs: 41, rating: 4.7, reviews: 20, nextCents: 3890, iban: 'FI14 2000 1800 0045 55' }),
  courier('joel', 'Joel Tuovinen', 'Auto', '0145', { seen: 'Viimeksi 26.12.', since: '24.11.2026', gigs: 63, rating: 4.8, reviews: 30, nextCents: 5210, iban: 'FI15 2000 1800 0045 66' }),
  courier('emma', 'Emma Kärkkäinen', 'Sähköpyörä', '0151', { seen: 'Viimeksi 22.12.', since: '2.12.2026', gigs: 18, rating: 5.0, reviews: 9, nextCents: 1980, iban: 'FI16 2000 1800 0045 77' }),
  courier('oskari', 'Oskari Hyvönen', 'Mopo', '0162', { seen: 'Viimeksi 19.12.', since: '7.12.2026', gigs: 12, rating: 4.5, reviews: 6, nextCents: 1140, iban: 'FI17 2000 1800 0045 88' }),
  courier('riku', 'Riku Laakso', 'Auto', '0170', { state: 'blocked', seen: 'Estetty 20.12.', reason: 'Kaksi tilausta jäi toimittamatta.', since: '15.11.2026', gigs: 27, rating: 3.9, reviews: 10, nextCents: 0, iban: 'FI19 2000 1800 0045 99' }),
]

// Pakolliset dokumentit samoilla säännöillä kuin palvelimella (0053).
export const docsOf = ({ vehicle, billing }) => ['Henkilökortti', ['Auto', 'Mopo'].includes(vehicle) && 'Ajokortti', billing === 'Oma yritys' && 'Pankkitodiste'].filter(Boolean)

// Juuri hyväksytty hakija näkyy heti kuskeissa.
export function fromApplication({ id, name, notes, cells: [contact, vehicle, billing] }) {
  return { id, name, phone: contact.name, email: contact.text, vehicle: vehicle.name, city: vehicle.text, billing: billing.name, iban: billing.text, state: 'offline', seen: 'Ei vielä ajanut', since: '29.12.2026', gigs: 0, rating: null, reviews: 0, nextCents: 0, notes }
}
