// Linkki listasivulle (hakusivu rivi-parametrilla): näyttää otsikon ja
// ravintolat ilman hakukenttää eikä tee hakua (käyttäjän pyyntö 10.12.2026).
export const listPageHref = (filter, title) =>
  `/haku?q=${encodeURIComponent(filter)}&rivi=${encodeURIComponent(title)}`
