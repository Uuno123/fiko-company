import SettingsLayout from '../components/SettingsLayout.jsx'
import './Settings.css'

// Maksutavat: näkymä poistettu, linkki jää (käyttäjän pyyntö 8.12.2026).
// Sivulla vain "Tulossa pian", kunnes oikea korttien tallennus (Stripe
// SetupIntent) tehdään. Aiempi esittelylomake löytyy git-historiasta.
export default function SettingsPayments() {
  return (
    <SettingsLayout title="Maksutavat">
      <h2 className="settings-coming-soon">Tulossa pian</h2>
    </SettingsLayout>
  )
}
