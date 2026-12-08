import SettingsLayout from '../components/SettingsLayout.jsx'
import './Settings.css'

// Salasana: näkymä poistettu, linkki jää (käyttäjän pyyntö 8.12.2026).
// Sivulla vain "Tulossa pian". Aiempi sisältö löytyy git-historiasta.
export default function SettingsPassword() {
  return (
    <SettingsLayout title="Salasana">
      <h2 className="settings-coming-soon">Tulossa pian</h2>
    </SettingsLayout>
  )
}
