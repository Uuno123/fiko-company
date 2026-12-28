// "5 tuotetta"
export function countText(items) {
  const count = items.reduce((sum, { quantity }) => sum + quantity, 0)
  return count === 1 ? '1 tuote' : `${count} tuotetta`
}
