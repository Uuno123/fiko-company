export function formatPrice(cents) {
  return (cents / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
}

// Hintakenttään jää vain hinta: numerot, yksi pilkku ja enintään kaksi desimaalia.
export function cleanPriceInput(text) {
  const [whole, ...rest] = text.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',')
  const euros = whole.slice(0, 2)
  return rest.length && euros ? `${euros},${rest.join('').slice(0, 2)}` : euros
}

// Siistii pitkän, Nominatimin raa'an display_name-osoitteen ("2, Katu, Kaupunginosa, Kaupunki,
// Seutukunta, Maakunta, Maa-alue, Postinumero, Maa") lyhyeksi "Katu 2, Postinumero Kaupunki"
// -muotoon, kun kumppanin osoite on tallentunut sellaisenaan. Ei koske jo siistejä osoitteita
// (esim. "Puijonkatu 15, 70100 Kuopio"), joissa on korkeintaan kaksi pilkulla erotettua osaa.
export function formatDisplayAddress(address, city) {
  if (!address) return address
  const parts = address
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (parts.length <= 2) return address

  const postalMatch = address.match(/\b\d{5}\b/)
  const postalCode = postalMatch ? postalMatch[0] : ''

  let streetPart = parts[0]
  if (/^\d+[a-z]?$/i.test(parts[0]) && parts[1]) {
    streetPart = `${parts[1]} ${parts[0]}`
  }

  // Ilman erikseen annettua kaupunkia se päätellään Nominatimin järjestyksestä:
  // kaupunki on aina juuri ennen "X seutukunta" -osaa.
  const regionIndex = parts.findIndex((part) => /seutukunta$/i.test(part))
  const cityPart = city || (regionIndex > 0 ? parts[regionIndex - 1] : '')
  const tail = [postalCode, cityPart].filter(Boolean).join(' ')
  return [streetPart, tail].filter(Boolean).join(', ') || address
}

// "Metsurintie 27, 70150 Kuopio" -> { street: 'Metsurintie 27', postalCode: '70150', city: 'Kuopio' }.
// Kassan osoitekentät esitäytetään tästä, ja tilauksen osoite kootaan takaisin joinAddress():lla.
export function splitAddress(address) {
  const [street = '', ...rest] = (formatDisplayAddress(address) || '').split(',').map((part) => part.trim())
  const locality = rest.join(' ')
  const postalCode = locality.match(/\b\d{5}\b/)?.[0] ?? ''
  return { street, postalCode, city: locality.replace(postalCode, '').trim() }
}

// Porras ja asunto: "A 12". Jos porras on jo asunnossa ("A" ja "A7"), se ei toistu.
export function doorLine(staircase, apartment) {
  const stair = staircase?.trim() ?? ''
  const door = apartment?.trim() ?? ''
  const rest = door.slice(stair.length)
  if (stair && door.toLowerCase().startsWith(stair.toLowerCase()) && /^\s*\d/.test(rest)) return door
  return [stair, door].filter(Boolean).join(' ')
}

// Porras ja asunto kuuluvat katuosoitteen perään: "Metsurintie 27 A 7, 70150 Kuopio".
export function joinAddress({ street, staircase, apartment, postalCode, city }) {
  const streetLine = [street?.trim(), doorLine(staircase, apartment)].filter(Boolean).join(' ')
  const locality = [postalCode, city].map((part) => part?.trim()).filter(Boolean).join(' ')
  return [streetLine, locality].filter(Boolean).join(', ')
}

// Suomalainen puhelinnumero kentän muodossa ilman +358-etuliitettä ja etunollaa:
// "+358 40 123 4567", "0401234567" -> "401234567" (välilyönnit säilyvät).
export function nationalPhone(phone) {
  return String(phone ?? '')
    .trim()
    .replace(/^(\+|00)\s*358\s*/, '')
    .replace(/^0/, '')
}

// Tallennettava muoto: "+358401234567". Toimii suoraan tel:-linkkinä.
export function internationalPhone(phone) {
  const digits = nationalPhone(phone).replace(/\D/g, '')
  return digits ? `+358${digits}` : ''
}

// Näyttömuoto: "+358 40 123 4567". Ulkomainen numero (muu kuin +358) näytetään sellaisenaan.
export function formatPhone(phone) {
  const raw = String(phone ?? '').trim()
  if (/^\+(?!358)/.test(raw)) return raw
  const digits = nationalPhone(raw).replace(/\D/g, '')
  if (!digits) return ''
  const groups = digits.length === 9 ? [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5)] : digits.match(/.{1,3}/g)
  return `+358 ${groups.join(' ')}`
}

// Koko nimi kahteen kenttään: ensimmäinen sana etunimeksi, loput sukunimeksi.
export function splitName(name) {
  const [first = '', ...rest] = String(name ?? '')
    .trim()
    .split(/\s+/)
  return { first, last: rest.join(' ') }
}

// Yläpalkin nimi yhdelle riville (käyttäjä 25.12.2026): keskeltä pois "Kuopio",
// esim. "McDonald's Kuopio Tehdaskatu" -> "McDonald's Tehdaskatu".
export function headerName(name) {
  return (name ?? '').replace(/ Kuopio (?=\S)/, ' ')
}

// Kortin ja ravintolasivun nimi: McDonald'sista "Kuopio" pois (käyttäjä 31.12.2026).
export function restaurantTitle(name) {
  return /^McDonald's/.test(name ?? '') ? headerName(name) : name
}

// Matka: "800 m" tai "1,6 km". Tyhjä, jos matkaa ei tiedetä.
export function formatDistance(km) {
  if (!Number.isFinite(km)) return ''
  return km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : `${km.toFixed(1).replace('.', ',')} km`
}

// Nimikirjaimet tilinappiin: "Testi Asiakas" -> "TA", muuten sähköpostin alkukirjain.
export function customerInitials(customer) {
  const parts = customer?.name?.trim().split(/\s+/).filter(Boolean) ?? []
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return (parts[0]?.[0] || customer?.email?.[0] || '?').toUpperCase()
}
