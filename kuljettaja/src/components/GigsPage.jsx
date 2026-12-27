import { useEarnings } from '../lib/earnings'
import { useSession } from '../lib/session'
import Page from './Page'
import { BodyText, Button } from './ui'

// Sivu, joka näyttää kuljettajan toimitetut keikat: children(gigs).
export default function GigsPage({ title, children }) {
  const { courier } = useSession()
  const earnings = useEarnings(courier.id)
  return (
    <Page title={title}>
      <Gigs {...earnings}>{children}</Gigs>
    </Page>
  )
}

// Keikat, tai virhe ja uusi yritys, jos niitä ei saatu.
export function Gigs({ gigs, failed, reload, children }) {
  if (gigs) return children(gigs)
  if (!failed) return null
  return (
    <>
      <BodyText>Keikkoja ei saatu haettua. Tarkista netti ja yritä uudelleen.</BodyText>
      <Button title="Yritä uudelleen" onPress={reload} />
    </>
  )
}
