// Esittelyravintolan tuotteiden valinnat (käyttäjä 29.12.2026): aterialle koko,
// lisuke ja juoma, burgereille lisät ja "Jätä pois" tuotteen omista aineista.
// Samat rivit samoilla tunnuksilla ovat tiedostossa supabase/demo_options.sql,
// jotta palvelin laskee lisien hinnan kuten sivu (backend/src/routes/payments.js).
// Jos muutat näitä, päivitä myös se.

// [ryhmä, asetukset, [[nimi, lisähinta sentteinä], ...]]. Pakollisessa ensimmäinen on valmiiksi valittu.
const ONE = { selection_type: 'single', min_selections: 1, max_selections: 1 }
const SIZE = ['Aterian koko', ONE, [['Keskikokoinen', 0], ['Iso', 150]]]
const SIDE = ['Lisuke', ONE, [['Ranskalaiset', 0], ['Lohkoperunat', 50], ['Porkkanat', 0]]]
const DRINK = [
  'Juoma',
  ONE,
  [['Coca-Cola Zero', 0], ['Coca-Cola', 0], ['Fanta', 0], ['Sprite', 0], ['Vesi', 0], ['Pirtelö', 150]],
]
const EXTRAS = [
  'Lisää burgeriin',
  { selection_type: 'multi', min_selections: 0, max_selections: 4 },
  [['Pekoni', 150], ['Juustosiivu', 80], ['Ylimääräinen pihvi', 250], ['Jalapeno', 60]],
]
const DIPS = [
  'Dippi',
  { selection_type: 'multi', min_selections: 0, max_selections: 3 },
  [['Majoneesi', 70], ['Barbeque', 70], ['Currykastike', 70]],
]
// Aine tuotteen kuvauksessa -> mitä keittiölle lukee.
const LEAVE_OUT = [
  [/juusto|cheddar/i, 'Ei juustoa'],
  [/pekoni/i, 'Ei pekonia'],
  [/sipuli/i, 'Ei sipulia'],
  [/suolakurk/i, 'Ei suolakurkkua'],
  [/tomaat/i, 'Ei tomaattia'],
  [/salaat/i, 'Ei salaattia'],
  [/kasti|majonees|ketsup|sinap/i, 'Ei kastiketta'],
]

// Pysyvä tunnus tuotteen id:stä: ryhmä g = ...gg00, sen vaihtoehto o = ...ggoo.
const hex = (n) => n.toString(16).padStart(2, '0')
const idOf = (itemId, group, option = 0) => itemId.slice(0, -4) + hex(group) + hex(option)

export function demoOptionGroups(item) {
  const leaveOut = LEAVE_OUT.filter(([pattern]) => pattern.test(item.description ?? '')).map(([, name]) => [name, 0])
  const groups = [
    ...(item.category === 'Ateriat' ? [SIZE, SIDE, DRINK] : []),
    EXTRAS,
    ...(leaveOut.length ? [['Jätä pois', { selection_type: 'multi', min_selections: 0, max_selections: null }, leaveOut]] : []),
    DIPS,
  ]
  return groups.map(([name, rules, options], g) => ({
    id: idOf(item.id, g + 1),
    menu_item_id: item.id,
    name,
    ...rules,
    free_selections: 0,
    display_order: g,
    menu_item_options: options.map(([optionName, cents], o) => ({
      id: idOf(item.id, g + 1, o + 1),
      group_id: idOf(item.id, g + 1),
      name: optionName,
      price_delta_cents: cents,
      is_default: rules.min_selections > 0 && o === 0,
      display_order: o,
    })),
  }))
}
