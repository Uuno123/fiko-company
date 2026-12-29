// Kartan värit: OpenFreeMapin ilmainen Positron-kartta HQ:n vaaleaan ja tummaan
// tilaan. Vaaleat värit ovat samat kuin asiakkaan sivulla (frontend/src/lib/mapStyle.js).
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'

const LIGHT = { land: '#f2f3f5', residential: '#eef0f3', building: '#e8eaee', outline: '#dde0e5', green: '#e6e9e6', water: '#a9d4f3', road: '#ffffff', casing: '#d7dbe1', rail: '#d3d7dd', place: '#2f343a', label: '#646a72', waterLabel: '#3b79a8' }
const DARK = { land: '#191a1b', residential: '#1c1d1e', building: '#222425', outline: '#2a2c2e', green: '#1d211e', water: '#1c3344', road: '#36383a', casing: '#242627', rail: '#2f3133', place: '#d8d9d6', label: '#a3a49f', waterLabel: '#7fa9c6' }

const paintOf = (c) => ({
  background: { 'background-color': c.land },
  road_area_pier: { 'fill-color': c.land },
  road_pier: { 'line-color': c.land },
  park: { 'fill-color': c.green },
  landcover_wood: { 'fill-color': c.green },
  landuse_residential: { 'fill-color': c.residential },
  water: { 'fill-color': c.water },
  waterway: { 'line-color': c.water },
  building: { 'fill-color': c.building, 'fill-outline-color': c.outline },
})

const FINNISH_NAME = ['coalesce', ['get', 'name:fi'], ['get', 'name:latin'], ['get', 'name']]

export function colorMap(style, dark) {
  const c = dark ? DARK : LIGHT
  const paint = paintOf(c)
  const layers = style.layers
    .filter((layer) => !/shield/.test(layer.id))
    .map((layer) => {
      const { id, type } = layer
      const next = { ...layer, paint: { ...layer.paint, ...paint[id] } }
      if (type === 'line' && /casing/.test(id)) next.paint['line-color'] = c.casing
      else if (type === 'line' && /^(highway|tunnel)/.test(id)) next.paint['line-color'] = c.road
      else if (type === 'line' && /^railway/.test(id)) next.paint['line-color'] = c.rail
      if (type === 'symbol' && layer.layout?.['text-field']) {
        next.paint['text-color'] = /water/.test(id) ? c.waterLabel : /^label_(?!other)/.test(id) ? c.place : c.label
        next.paint['text-halo-color'] = /water/.test(id) ? c.water : c.land
        if (JSON.stringify(layer.layout['text-field']).includes('name_en')) next.layout = { ...layer.layout, 'text-field': FINNISH_NAME }
      }
      return next
    })
  return { ...style, layers }
}
