// Asiakkaan nimikirjaimet (esim. "UJ") tilin palloon (10.12.2026).
export function initialsFor(customer) {
  const parts = customer?.name?.trim().split(/\s+/).filter(Boolean) ?? []
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return (parts[0]?.[0] || customer?.email?.[0] || '?').toUpperCase()
}
