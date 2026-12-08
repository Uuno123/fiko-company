import SettingsLayout from '../components/SettingsLayout.jsx'
import './Settings.css'

// Ilmoitukset: näkymä poistettu, linkki jää (käyttäjän pyyntö 8.12.2026).
// Sivulla vain "Tulossa pian". Aiempi sisältö löytyy git-historiasta.
export default function SettingsNotifications() {
  return (
    <SettingsLayout title="Ilmoitukset">
      <h2 className="settings-coming-soon">Tulossa pian</h2>
    </SettingsLayout>
  )
}
