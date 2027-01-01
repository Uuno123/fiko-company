// Osoitteen täytetty suuntanuoli: sama etusivun osoiterivillä ja osoiteikkunassa (käyttäjä 1.1.2027).
export default function LocationArrow({ className, size = 21 }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M21.2 2.8 2.9 10.3c-1 .4-.9 1.8.1 2.1l7.1 1.9c.3.1.5.3.6.6l1.9 7.1c.3 1 1.7 1.1 2.1.1L22.2 3.8c.3-.6-.4-1.3-1-1Z" fill="currentColor" />
    </svg>
  )
}
