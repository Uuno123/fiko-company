// "Katu 13 B 14, 70150 Kuopio" -> katu ja postinumero kaupunkeineen.
export function splitAddress(address = '') {
  const [street, ...area] = address.split(',')
  return { street: street.trim(), area: area.join(',').trim() }
}

// "Katu 13 B 14" -> katu, porras ja asunto. Epäselvä osoite jää kokonaan katuriville.
function splitStreet(line) {
  const [, street, staircase, apartment] = line.match(/^(.*\D\d+[a-zåäö]?)(?:\s+([A-ZÅÄÖ]))?\s+(?:as\.?\s*)?(\d+[a-z]?)$/) ?? []
  return street ? { street, staircase, apartment } : { street: line }
}

const AT_DOOR = /^jätä (?:tilaus )?ovelle\.?$/i
const FLOOR = /^(\d+)\.?\s*(?:krs|kerros)\.?$/i
const DOOR_CODE = /^(?:ovi)?koodi:?\s*(\S+)$/i
const NEEDLESS = /^(?:kerrostalo|muu)$/i

// Kassa tallentaa ohjeet yhtenä tekstinä: "Jätä ovelle - Kerrostalo, 3. krs · ovikoodi
// 1234 · Soita ovikelloa". Vain kokonaan tunnistettu kohta erotetaan, kaikki muu
// jää asiakkaan pyyntöön (wish), jotta mitään ei katoa.
export function dropoffDetails({ address, notes }) {
  const { street: line, area } = splitAddress(address)
  const found = { atDoor: false, floor: null, doorCode: null }
  const isWish = (part) => {
    if (!part || NEEDLESS.test(part)) return false
    if (AT_DOOR.test(part)) found.atDoor = true
    else if (!found.floor && FLOOR.test(part)) found.floor = part.match(FLOOR)[1]
    else if (!found.doorCode && DOOR_CODE.test(part)) found.doorCode = part.match(DOOR_CODE)[1]
    else return true
    return false
  }
  const wish = (notes ?? '')
    .split(/\s[·-]\s|\n/)
    .map((text) => text.split(/,\s+/).map((part) => part.trim()).filter(isWish).join(', '))
    .filter(Boolean)
    .join('\n')
  return { ...splitStreet(line), area, ...found, wish }
}
